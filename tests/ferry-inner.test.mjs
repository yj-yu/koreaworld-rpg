import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as THREE from 'three';
import { createFerries } from '../public/traffic-ext/ferries.js';
import { FERRIES } from '../public/traffic-ext/ferries-data.js';
import '../public/traffic-ext/boat-details.js';

test('car ferries recover interrupted route and close-up imports once per map', async t => {
  const previous = globalThis.__game;
  globalThis.__game = { hour: 8, weekday: 2, heightAt: () => 2, coverAt: () => 3,
    streamer: { hasTerrainAt: () => true } };
  t.after(() => {
    if (previous === undefined) delete globalThis.__game;
    else globalThis.__game = previous;
  });
  const owner = new URL('../public/traffic-ext/ferries.js', import.meta.url).href;
  const data = './ferries-data.js', detail = './boat-details.js', retry = '?retry=1';
  const attempts = [], timers = new Map();
  let offline = true;
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (context.parentURL !== owner) return next(specifier, context);
      const path = specifier.split('?')[0];
      if (path !== data && path !== detail) return next(specifier, context);
      attempts.push(specifier);
      if (offline || specifier === path) throw Error('interrupted transfer');
      // Serve the real, preloaded modules so completion needs no filesystem timing.
      return next(path, context);
    }
  });
  t.after(() => hooks.deregister());
  t.mock.method(globalThis, 'setTimeout', (fn, delay) => {
    timers.set(fn, delay);
    return fn;
  });
  t.mock.method(globalThis, 'clearTimeout', fn => timers.delete(fn));
  t.mock.method(console, 'warn', () => {});
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const fire = async () => {
    assert.deepEqual([...timers.values()], [5000]);
    const [fn] = timers.keys();
    timers.delete(fn);
    fn();
    await settle();
  };
  const start = () => {
    const scene = new THREE.Scene(), light = new THREE.DirectionalLight();
    light.castShadow = true;
    scene.add(light);
    const ferry = createFerries({ THREE, scene, assetUrl: p => p });
    t.after(() => ferry.dispose());
    return ferry;
  };
  const gone = start();
  await settle();
  assert.equal(timers.size, 1);
  gone.dispose();
  assert.equal(timers.size, 0);
  assert.deepEqual(attempts.splice(0), [data]);

  const stranded = start();
  await settle();
  await fire();
  assert.deepEqual(attempts.splice(0), [data, data + retry]);
  assert.equal(timers.size, 0);
  assert.equal(stranded.routes.length, 0);
  stranded.dispose();

  offline = false;
  const ferry = start();
  await settle();
  assert.equal(ferry.routes.length, 0);
  await fire();
  assert.deepEqual(attempts.splice(0), [data, data + retry]);
  assert.equal(ferry.routes.length, FERRIES.routes.length);
  const [x, z] = ferry.routes[0].a.land;
  const visit = p => ferry.update(0, p, 'noon');
  visit({ x, z });
  const hull = ferry.meshes[0], matrix = new THREE.Matrix4();
  assert.ok(hull.count > 0);
  hull.getMatrixAt(0, matrix);
  const near = new THREE.Vector3().setFromMatrixPosition(matrix);
  visit(near);
  const fallback = hull.geometry;
  await settle();
  for (let i = 0; i < 30; i++) visit(near);
  assert.deepEqual(attempts, [detail]);
  visit({ x: 0, z: 0 });
  await fire();
  assert.deepEqual(attempts, [detail], 'no detail download while away');
  visit(near);
  await settle();
  visit(near);
  assert.notEqual(hull.geometry, fallback);
  assert.deepEqual(attempts.splice(0), [detail, detail + retry]);
  ferry.dispose();

  // The original URLs still fail. A new map should not stall for another timeout.
  const returned = start();
  await settle();
  assert.equal(returned.routes.length, FERRIES.routes.length);
  returned.update(0, near, 'noon');
  await settle();
  assert.deepEqual(attempts, [data + retry, detail + retry]);
  assert.equal(timers.size, 0);
});
