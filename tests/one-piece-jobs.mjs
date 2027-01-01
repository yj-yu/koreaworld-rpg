// Jobs that held one frame for 13 to 57 ms are cut into steps or look things up in a grid. Their results stay the same to the last number.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import { stallShare } from '../public/app-ext/rooftops.js';
import { storeFor, textOf } from '../public/lib/shader-shelf.js';
import { winterParts, winterSteps } from '../public/props-ext/plaza-season.js';
import { make } from '../public/props/block-yards.js';
import { roomSteps } from '../src/landmarks/night.js';

const read = f => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url)));
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const drain = steps => { let r, n = 0; do { r = steps.next(); n++; } while (!r.done); return [r.value, n]; };

{ // The stall a corner belongs to: the grid answers as a look at every stall does, on both sides of zero and where two stalls touch.
  const stalls = Array.from({ length: 300 }, () => [(rnd() - .5) * 90, (rnd() - .5) * 90, rnd() * 7]), at = stallShare(stalls);
  const all = (x, z, pad) => {
    for (const [i, [a, b, yaw]] of stalls.entries()) {
      const dx = x - a, dz = z - b, c = Math.cos(yaw), s = Math.sin(yaw);
      if (dx * dx + dz * dz <= 9 && Math.abs(dx * c - dz * s) < 1.1 + pad && Math.abs(dx * s + dz * c) < .58 + pad) return .25 + .75 * ((Math.imul(i + 7, 2654435761) >>> 8) % 1000) / 1000;
    }
    return 0;
  };
  let hit = 0;
  for (let i = 0; i < 40000; i++) { const x = (rnd() - .5) * 100, z = (rnd() - .5) * 100, pad = i & 1 ? 1.6 : .55, v = at(x, z, pad); assert.equal(v, all(x, z, pad)); if (v) hit++; }
  assert.ok(hit > 5000 && hit < 39000, 'corners in stalls ' + hit);
}
{ // The list of shaders: the pieces make the text JSON.stringify gives, and a list forgotten while it is written stays forgotten.
  const data = { form: 3, lines: Array.from({ length: 9000 }, (_, i) => 'float a' + i + ' = "값";\n'), rows: [[0, [1, 2], [3]], undefined, [1, [], [4]]], none: undefined, empty: [], deep: { a: [1] } };
  const parts = [...textOf(data)];
  assert.equal(parts.join(''), JSON.stringify(data)); assert.equal([...textOf({})].join(''), '{}');
  assert.ok(parts.length > 3 && parts.every(t => t.length < 62000), 'pieces ' + parts.map(t => t.length));
  const kept = new Map(), before = globalThis.caches;
  globalThis.caches = { open: async () => ({ match: async k => kept.get(k), put: async (k, r) => { kept.set(k, r); }, delete: async k => kept.delete(k) }) };
  const store = storeFor('last');
  await store.write(data); assert.deepEqual(await store.read(), JSON.parse(JSON.stringify(data)));
  const late = store.write(data); await store.forget(); await late;
  assert.equal(kept.size, 0, 'forgotten while it was written');
  globalThis.caches = before;
}
{ // Circles round landmark sites: a clipped site is found by name as by comparing with each name.
  const { origin } = read('chunks/manifest.json'), t = read('data/landmark-tree-clear.json'), { siteEx } = make({});
  const labels = t.circles.map(c => c[3]).filter(s => typeof s === 'string'), names = [];
  for (let i = 0; i < labels.length; i += 9) names.push(labels[i].replace('지방 랜드마크 ', ''), labels[i].split(' ')[0]);
  names.push('없는 곳', '');
  const slow = c => names.some(n => c[3] === '지방 랜드마크 ' + n || typeof c[3] === 'string' && c[3].startsWith(n + ' '));
  const want = t.circles.filter(c => !slow(c)).map(c => [(c[1] - origin.lon) * origin.kx, (origin.lat - c[0]) * origin.kz, Math.min(c[2], 60)]);
  assert.ok(want.length && want.length < t.circles.length, want.length + ' of ' + t.circles.length);
  assert.deepEqual(siteEx(t, origin, names), want);
  assert.equal(siteEx(t, origin).length, t.circles.length); assert.deepEqual(siteEx(t, null), []);
}
{ // Loose parts of a model: corners at the same place belong together, also when one of them is at -0.
  // A bud has 12 places, each face brings its own corners there.
  const pos = [], col = [], idx = [], bud = new THREE.IcosahedronGeometry(.1).attributes.position;
  for (let k = 0; k < 300; k++) for (let i = 0; i < bud.count; i++) {
    const at = [bud.getX(i) + k % 20 * 2, bud.getY(i), bud.getZ(i) + (k / 20 | 0) * 2].map(v => Math.abs(v) < 1e-6 ? i & 1 ? -0 : 0 : v);
    idx.push(pos.length / 3); pos.push(...at); col.push(220, 200, 210);
  }
  const p = new Float32Array(pos), c = new Uint8Array(col), whole = winterParts(p, c, idx), [cut, n] = drain(winterSteps(p, c, idx));
  assert.deepEqual(cut, whole); assert.ok(n > 5, 'steps ' + n);
  assert.equal(whole.length, 300); assert.ok(p.some(v => Object.is(v, -0)) && whole.every((q, k) => q.kind === 'flower' && q.v.length === bud.count && q.v[0] === k * bud.count));
}
{ // The rooms of a tower take many short steps.
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const doc = await io.readBinary(readFileSync(new URL('../public/models/heroes/parc1.glb', import.meta.url))), scene = new THREE.Group();
  let corners = 0;
  for (const node of doc.getRoot().listNodes()) for (const prim of node.getMesh()?.listPrimitives() || []) {
    const name = prim.getMaterial().getName(); if (!/^(InsulatedGlass|OfficeGlow|LobbyGlow)$/.test(name)) continue;
    const g = new THREE.BufferGeometry(), m = new THREE.MeshStandardMaterial();
    for (const [k, s] of [['position', 'POSITION'], ['normal', 'NORMAL'], ['color', 'COLOR_0']]) {
      const a = prim.getAttribute(s), w = a.getElementSize(), out = new Float32Array(a.getCount() * w);
      for (let i = 0; i < a.getCount(); i++) out.set(a.getElement(i, []), i * w);
      g.setAttribute(k, new THREE.BufferAttribute(out, w));
    }
    g.setIndex([...prim.getIndices().getArray()]); m.name = name; corners += g.attributes.position.count;
    const o = new THREE.Mesh(g, m); o.applyMatrix4(new THREE.Matrix4().fromArray(node.getWorldMatrix())); scene.add(o);
  }
  scene.updateMatrixWorld(true);
  const [rooms, n] = drain(roomSteps(scene, { bay: 1.62, hotel: [46, 53, 60] }));
  assert.ok(rooms > 1500 && n > corners / 2048 * 2, rooms + ' rooms in ' + n + ' steps for ' + corners + ' corners');
}
console.log('[PASS] one-piece jobs: grid, pieces and steps give the same results');
