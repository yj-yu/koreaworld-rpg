import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { setGameDay } from '../public/lib/game-day.js';
import { createNature } from '../public/nature/index.js';
import { CANOLA, IL } from '../public/nature/jeju-ground.js';

test('Jeju scenery is local to a visit, including pending imports and frame jobs', async t => {
  let nature;
  t.after(() => nature?.dispose());
  function replace(key, value) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => before ? Object.defineProperty(globalThis, key, before) : delete globalThis[key]);
    globalThis[key] = value;
  }
  let tick;
  const frames = [], scene = new THREE.Scene(), pos = { x: 0, z: 0 };
  const drain = () => {
    for (let i = 0; i < 500 && frames.length; i++) frames.shift()();
    assert.equal(frames.length, 0);
  };
  replace('setInterval', (fn, period) => { if (period === 500) tick ??= fn; });
  replace('requestAnimationFrame', fn => frames.push(fn));
  replace('cancelAnimationFrame', () => {});
  replace('document', { baseURI: 'https://local.invalid/' });
  replace('fetch', async () => { throw Error('offline'); });
  replace('__game', {
    scene, st: { pos, mode: 'walk' },
    manifest: { origin: { lat: 37.5, lon: 127, kx: 88000, kz: 111000 } },
    heightAt: () => 10, coverAt: () => 11,
    streamer: {
      collider: { kindAt: () => 0, extra: [], hits: () => false },
      roadsOfChunk: () => [], roadWaysAround: () => [],
    },
  });
  const textures = new Set();
  class DataTexture extends THREE.DataTexture {
    constructor(...args) {
      super(...args);
      if (this.image.width !== 512 || this.image.height !== 512) return;
      textures.add(this);
      this.addEventListener('dispose', () => textures.delete(this));
    }
  }
  nature = createNature({ THREE: { ...THREE, DataTexture } }, scene);
  const go = (x = 0, z = 0) => { Object.assign(pos, { x, z }); tick(); };
  const arrive = () => go(IL.x, IL.z);
  const island = () => scene.children.filter(m => m.name.startsWith('jeju-'));
  const settle = async () => {
    await import('../public/nature/jeju.js');
    await new Promise(resolve => setImmediate(resolve));
  };

  go();
  assert.equal(island().length, 0);
  arrive();
  go(); // leave before import resolves
  await settle();
  arrive();
  assert.equal(island().length, 0, 'late import must not install a stale visit');
  await settle();
  tick();
  const fields = scene.getObjectByName('jeju-fields');
  assert.ok(fields);
  go(); // leave while the field layout and rock texture are queued
  drain();
  assert.equal(island().length, 0);
  assert.equal(textures.size, 0);

  for (let visit = 0; visit < 2; visit++) {
    arrive();
    await settle();
    // Picture, distant and detailed geometry each run in their own frame jobs.
    for (let i = 0; i < 4; i++) { tick(); drain(); }
    const meshes = island();
    assert.ok(scene.getObjectByName('jeju-ilchul'));
    assert.ok(scene.getObjectByName('jeju-groves'));
    assert.ok(scene.getObjectByName('jeju-fields').count > 0);
    assert.equal(textures.size, 1, 'one rock texture per visit');
    const used = new Set(meshes.flatMap(m => m.isInstancedMesh
      ? [m, m.geometry, m.material] : [m.geometry, m.material]));
    for (const resource of used) resource.addEventListener('dispose', () => used.delete(resource));
    go();
    drain();
    assert.equal(island().length, 0);
    assert.equal(textures.size, 0);
    assert.equal(used.size, 0, 'dispose each mesh buffer and material on departure');
  }

  // The winter flower texture is expensive to paint. Crossing the strait
  // must neither repaint it nor wait for another dynamic import on return.
  let paintings = 0, releases = 0;
  t.after(() => setGameDay(null, true));
  replace('location', { search: '' });
  setGameDay('2092-07-01', true);
  go(CANOLA.x, CANOLA.z);
  drain();
  assert.equal(scene.getObjectByName('canola-field'), undefined);
  const grove = scene.getObjectByName('jeju-groves');
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
  grove.material.onBeforeCompile(shader);
  const fruit = shader.uniforms.uFldFruit;
  assert.equal(fruit.value, 0);
  const version = grove.instanceMatrix.version;
  setGameDay('2092-12-31', true);
  document.createElement = () => ({ getContext: () => ({
    save() {}, restore() {}, translate() {}, rotate() {}, beginPath() {},
    moveTo() {}, lineTo() {}, quadraticCurveTo() {}, fill() {}, stroke() {}, arc() {},
    getImageData(x, y, w, h) {
      paintings++;
      return { data: new Uint8ClampedArray(w * h * 4) };
    },
  }) });
  go(CANOLA.x, CANOLA.z);
  const crop = scene.getObjectByName('canola-field');
  assert.ok(crop?.count);
  assert.equal(fruit.value, 1);
  assert.equal(grove.instanceMatrix.version, version);
  setGameDay('2093-07-01', true);
  tick();
  tick();
  assert.equal(fruit.value, 0);
  assert.equal(crop.parent, null);
  location.search = '?season=winter';
  tick();
  assert.equal(crop.parent, scene);
  assert.equal(fruit.value, 1);
  crop.material.map.addEventListener('dispose', () => releases++);
  go();
  drain();
  assert.equal(crop.parent, null);
  go(CANOLA.x, CANOLA.z);
  assert.equal(scene.getObjectByName('canola-field'), crop);
  assert.equal(paintings, 1);
  assert.equal(releases, 0);
  location.search = '';
  setGameDay('2093-10-29', true);
  tick();
  const height = crop.instanceMatrix.array[5];
  assert.equal(paintings, 2);
  setGameDay('2093-11-07', true);
  tick();
  assert.ok(crop.instanceMatrix.array[5] > height);
  assert.equal(paintings, 2, 'growth without new flowers reuses the texture');
  setGameDay('2094-01-01', true);
  tick();
  assert.equal(paintings, 3);
  assert.equal(scene.getObjectByName('canola-field'), crop);
  nature.dispose();
  assert.equal(releases, 1);
  assert.equal(crop.parent, null);
});

test('a long jump retires queued Jeju layouts even while destination terrain loads', async t => {
  const { createFields } = await import('../public/nature/jeju-fields.js');
  const frames = new Map();
  let id = 0;
  for (const [key, fn] of Object.entries({
    requestAnimationFrame(cb) { frames.set(++id, cb); return id; },
    cancelAnimationFrame(i) { frames.delete(i); },
  })) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => before ? Object.defineProperty(globalThis, key, before) : delete globalThis[key]);
    globalThis[key] = fn;
  }
  const fields = createFields({ THREE, cover: () => 11, free: () => true, H: () => 20 }, new THREE.Scene());
  t.after(() => fields.dispose());
  const go = (x, ready = true) => fields.tick(x, 470000, () => ready);
  const drain = () => {
    for (let i = 0; frames.size && i < 500; i++) {
      const [key, fn] = frames.entries().next().value;
      frames.delete(key);
      fn();
    }
    assert.equal(frames.size, 0);
  };
  go(0);
  drain();
  assert.ok(fields.meshes.every(m => m.visible && m.count));
  go(45);
  const stale = frames.values().next().value;
  go(5000, false);
  assert.equal(frames.size, 0);
  assert.ok(fields.meshes.every(m => !m.visible));
  go(5000);
  stale();
  assert.equal(frames.size, 1);
  drain();
  for (const mesh of fields.meshes) {
    assert.ok(mesh.visible && mesh.count);
    for (let i = 0; i < mesh.count; i++) assert.ok(Math.abs(mesh.instanceMatrix.array[i * 16 + 12] - 5000) < 300);
  }
});
