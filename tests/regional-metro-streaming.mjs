// Regional travel still needs station metadata when the nearest stairs are far away.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createMetroEntrances } from '../public/props-ext/metro-entrances.js';

const read = path => JSON.parse(fs.readFileSync(new URL('../public/' + path, import.meta.url)));
const metro = read('props-ext/regional-metro.json');
const mall = read('props-ext/mall-exits.json');
const meta = read('data/subway-meta.json');
const rows = [...metro.e, ...mall.e];
const scene = new THREE.Scene(), before = scene.onBeforeRender;
const original = { fetch: globalThis.fetch, document: globalThis.document };
let calls = 0, canvases = 0, probes = 0;
globalThis.fetch = async url => {
  calls++;
  const data = String(url).endsWith('mall-exits.json') ? mall :
    String(url).endsWith('regional-metro.json') ? metro : meta;
  return { ok: true, json: async () => data };
};
const context = new Proxy({}, { get: () => () => {} });
globalThis.document = {
  baseURI: 'http://localhost/',
  createElement() { canvases++; return { getContext: () => context }; },
};

const api = createMetroEntrances({ THREE }, scene, () => { probes++; return 0; });
try {
  api.update(-120000, -80000);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(scene.userData.metroData, metro);
  for (let k = 0; k < 200; k++) api.update(-120000 + 310 * k, -80000);
  assert.equal(api.count, 0);
  assert.equal(probes, 0);
  assert.equal(scene.userData.mxV, 1);
  assert.ok(scene.children.every(m => !m.visible));
  // Check the actual canopy and glass against individually transformed
  // boxes, including the slope of the roof and the order of each face.
  for (const [kind, specs] of [['entrances', meta.geo.canopy], ['glass', meta.geo.glass]]) {
    const mesh = scene.getObjectByName('regional-metro-' + kind);
    const { position, normal } = mesh.geometry.attributes;
    let offset = 0;
    for (const [w, h, d, x, y, z, , rx, ry, rz] of specs) {
      const ref = new THREE.BoxGeometry(w, h, d).toNonIndexed();
      if (rx) ref.rotateX(rx);
      if (ry) ref.rotateY(ry);
      if (rz) ref.rotateZ(rz);
      ref.translate(x, y, z);
      const end = offset + ref.attributes.position.array.length;
      assert.deepEqual(position.array.subarray(offset, end), ref.attributes.position.array);
      assert.deepEqual(normal.array.subarray(offset, end), ref.attributes.normal.array);
      offset = end;
      ref.dispose();
    }
    assert.equal(offset, position.array.length);
  }

  // Visit every exit from an empty cell to avoid reusing the same 300 m
  // camera cell across samples. Match the order of the source.
  for (const [, x, z] of rows) {
    api.update(x, z);
    const expected = rows.filter(([, u, v]) => (u - x) ** 2 + (v - z) ** 2 < 900 ** 2);
    assert.equal(api.count, expected.length);
    assert.deepEqual(scene.userData.mx.map(m => [m.x, m.z, m.name, m.ref]),
      expected.map(([s, u, v, , ref]) => [u, v, metro.s[s]?.[0] || '', ref || '']));
    api.update(-120000, -80000);
    assert.equal(api.count, 0);
    assert.deepEqual(scene.userData.mx, []);
    const version = scene.userData.mxV;
    api.update(-121000, -81000);
    assert.equal(scene.userData.mxV, version);
  }
  // An empty cell after visiting a city must not retain its packed view.
  const camera = new THREE.PerspectiveCamera(60, 1, .1, 2000);
  const renderer = { isWebGLRenderer: true }, game = globalThis.__game;
  globalThis.__game = { camera };
  try {
    for (const city of ['busan', 'daejeon']) {
      const [, x, z] = rows.find(([si, u, v]) => metro.s[si]?.[4] === city &&
        rows.filter(([, a, b]) => (a - u) ** 2 + (b - v) ** 2 < 900 ** 2).length > 12);
      api.update(x, z);
      const n = api.count;
      camera.position.set(x, 2, z); camera.updateMatrixWorld();
      scene.onBeforeRender(renderer, scene, camera);
      for (const kind of ['entrances', 'glass']) {
        const m = scene.getObjectByName('regional-metro-' + kind), original = m.instanceMatrix;
        m.geometry.attributes._cull0?.onUploadCallback();
        m.onBeforeRender(renderer, scene, camera);
        assert.ok(m.count > 0 && m.count < n);
        const selected = Array.from({ length: m.count }, (_, i) => m.instanceMatrix.array[i * 16 + 12]);
        const all = Array.from({ length: n }, (_, i) => original.array[i * 16 + 12]);
        let last = -1;
        for (const a of selected) { last = all.indexOf(a, last + 1); assert.ok(last >= 0); }
        m.onAfterRender();
        assert.equal(m.count, n);
        assert.equal(m.instanceMatrix, original);
      }
      assert.equal(scene.userData.mx.length, n);
      api.update(-120000, -80000);
      assert.equal(api.count, 0);
    }
  } finally { if (game === undefined) delete globalThis.__game; else globalThis.__game = game; }
  assert.equal(canvases, 1);
  assert.equal(calls, 3);
  console.log('[PASS] Regional station and mall exits', rows.length);
} finally {
  api.dispose();
  globalThis.fetch = original.fetch;
  if (original.document === undefined) delete globalThis.document;
  else globalThis.document = original.document;
}
assert.equal(scene.children.length, 0);
assert.equal(scene.onBeforeRender, before);
