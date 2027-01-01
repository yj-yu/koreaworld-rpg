// Refit only the latest profile when missing packs return. No GPU, network or real retry delays.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { setImmediate as tick } from 'node:timers/promises';
import * as THREE from 'three';
import { getSh } from '../src/streamer.js';
import * as people from '../public/people/switch.js';

const read = p => readFileSync(new URL('../public/' + p, import.meta.url));
globalThis.fetch = async p => new Response(read(p));
globalThis.__koopLib = { THREE, getSh, ldJ: () => null, svJ() {} };
const avatar = await import('../public/avatar/avatar.js');
await avatar.loadAvatarMeta();
avatar.setAvatarUi(JSON.parse(read('data/world-static.json')).avatarUi);
const mgr = avatar.createAvatarManager({ st: {}, skins: { casual: new THREE.Group() } });
const waits = [], worn = [], starts = [], disposed = [];
const later = globalThis.setTimeout;
globalThis.setTimeout = (fn, ms) => { waits.push({ fn, ms }); };
const hooks = registerHooks({ load(url, context, next) {
  if (!url.endsWith('/public/people/player.js')) return next(url, context);
  return { format: 'module', shortCircuit: true, source: 'export const createPlayer = globalThis.makePlayer;' };
} });
let fitting, loading;
globalThis.makePlayer = async () => {
  const id = starts.push(people.canDraw());
  if (!people.canDraw()) throw Error('still cooling down');
  if (loading) await loading.promise;
  return { wear(p) { worn.push([id, p.ht]); return fitting?.promise; }, dispose: () => disposed.push(id) };
};
try {
  people.giveUp('test pack', new Error('offline'));
  assert.ok(await mgr.ensureReady());
  const change = ht => mgr.apply({ ...mgr.profile, ht }, false);
  await change(1); await tick();
  assert.ok(mgr.standing, 'the city can start with the packs offline');
  assert.deepEqual(starts, []);
  assert.deepEqual(waits.map(t => t.ms), [8000]);
  waits.shift().fn(); await tick();
  assert.deepEqual(starts, [true]);
  assert.deepEqual(worn, [[1, 1]]);
  assert.ok(people.canDraw() && mgr.standing && !waits.length);

  // The previous fitting fails after another stage has already recovered.
  fitting = Promise.withResolvers();
  await change(-2); await tick();
  assert.deepEqual(worn.at(-1), [1, -2]);
  people.giveUp('test pack', new Error('disconnected'));
  await change(2);
  const old = fitting; fitting = null;
  waits.shift().fn(); await tick();
  old.reject(Error('old outfit')); await tick();
  assert.deepEqual(worn.at(-1), [2, 2]);
  assert.deepEqual(disposed, [1]);
  assert.ok(people.canDraw() && !waits.length);

  // An actual failure still schedules recovery. Dispose during the next load.
  fitting = Promise.withResolvers();
  await change(0); await tick(); fitting.reject(Error('current outfit')); await tick();
  assert.equal(waits.length, 1);
  assert.ok(!people.canDraw());
  loading = Promise.withResolvers();
  waits.shift().fn(); await tick(); await change(1);
  mgr.dispose(); loading.resolve(); await tick();
  assert.deepEqual(disposed, [1, 2, 3]);
  assert.equal(worn.length, 4);
  assert.deepEqual(starts, [true, true, true]);
  console.log('Player cooldown, latest profile, late failure and disposal OK');
} finally {
  hooks.deregister();
  globalThis.setTimeout = later;
  delete globalThis.makePlayer;
}
