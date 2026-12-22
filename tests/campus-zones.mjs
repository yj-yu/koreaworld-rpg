// Load the actual campus documents, GLBs and distance switch without a browser or network.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import earcut from '../src/earcut.js';
import make from '../public/app-ext/zones.js';

const read = file => readFileSync('public/' + file);
const json = file => JSON.parse(read(file));
const expected = { uos: ['경농관', '100주년 기념관'], seoultech: ['다산관', '창학관'], knsu: ['본관'] };

// For every road and footpath segment, project the base onto its separation
// axis from that segment. The gap must exceed the half width plus tolerance.
function checkRoute(zone, gate) {
  const c = Math.cos(gate.ry), s = Math.sin(gate.ry);
  let clearance = Infinity;
  for (const [u0, v0, u1, v1] of gate.solids) {
    const x = gate.x - (u0 + u1) / 2 * c + (v0 + v1) / 2 * s;
    const z = gate.z + (u0 + u1) / 2 * s + (v0 + v1) / 2 * c;
    for (const r of zone.roads) {
      for (let i = 2; i + 3 < r.length; i += 2) {
        const dx = r[i + 2] - r[i], dz = r[i + 3] - r[i + 1];
        if (!dx && !dz) continue;
        const t = Math.min(1, Math.max(0, ((x - r[i]) * dx + (z - r[i + 1]) * dz) / (dx * dx + dz * dz)));
        const vx = x - r[i] - dx * t, vz = z - r[i + 1] - dz * t, d = Math.hypot(vx, vz);
        const reach = ((u1 - u0) * Math.abs(vx * c - vz * s) + (v1 - v0) * Math.abs(vz * c + vx * s)) / (2 * d);
        clearance = Math.min(clearance, d - reach - r[1] / 2);
      }
    }
  }
  assert.ok(clearance >= .5, zone.id + ' gate overlaps a path');
  return clearance;
}

const canvas = {
  fillRect() {}, fillText() {}, strokeRect() {}, createLinearGradient: () => ({ addColorStop() {} }),
  save() {}, translate() {}, scale(x, y) { assert.ok(Number.isFinite(x) && x > 0); assert.equal(y, 1); }, restore() {},
};
globalThis.document = { createElement: () => ({ getContext: () => canvas }) };
globalThis.fetch = async file => ({ ok: true, json: () => json(file) });
let requests = 0, loaded;
class LocalLoader extends GLTFLoader {
  loadAsync(file) {
    requests++;
    loaded = this.parseAsync(Uint8Array.from(read(file)).buffer, '');
    return loaded;
  }
}
const nightUniform = { value: .8 };
const { createZoneManager } = make({
  THREE, GLTFLoader: LocalLoader, mergeGeometries, earcut, nightUniform, dropCpu: g => g, assetUrl: path => path,
  bounds: () => ({ x0: -1e5, x1: 1e5, z0: -1e5, z1: 1e5 }), heightAt: (x, z) => 20 + x * .02 + z * .01,
});

for (const [id, names] of Object.entries(expected)) {
  const zone = json('zones/' + id + '.json'), { detail } = zone;
  assert.deepEqual(detail.names, names);
  assert.equal(detail.estimated, true);
  const gate = zone.monuments.find(m => m.kind === detail.gate);
  const clearance = checkRoute(zone, gate);
  const bytes = read(detail.model);
  const { issues, info } = await validateBytes(bytes);
  assert.equal(issues.numErrors + issues.numWarnings, 0);
  assert.ok(bytes.length < 650 * 1024 && info.totalTriangleCount < 15000);

  const [lon, lat] = zone.origin;
  const scene = new THREE.Scene();
  const coll = { extra: [], addExtra(entries) { this.extra.push(...entries); } };
  const manager = createZoneManager(scene, [], null, { origin: { lon, lat, kx: 88000, kz: 111000 }, coll });
  const previous = requests;
  await manager.ensureAt(0, 0);
  const entry = manager.get(id), built = entry.procBuilt;
  assert.equal(built.footprints.length, zone.buildings.length);
  assert.equal(coll.extra.filter(f => f.name === gate.name).length, gate.solids.length);
  if (gate.island) {
    // From either side of the approach, leave the tower and its plaque clear.
    const trees = built.node.children.find(o => o.isInstancedMesh);
    const m = new THREE.Matrix4();
    for (let i = 0; i < trees.count; i++) {
      trees.getMatrixAt(i, m);
      const x = m.elements[12] / entry.tx.sx, z = m.elements[14] / entry.tx.sz;
      assert.ok(Math.hypot(x + 301, z - 38) > 10, 'tree on the UOS island');
    }
  }
  const count = () => {
    let n = 0;
    built.node.traverseVisible(o => { if (o.isMesh) n++; });
    return n;
  };
  const far = { x: 1500, z: 0 }, near = { x: 0, z: 0 };
  manager.update(far);
  const fallbackDraws = count();
  assert.equal(requests, previous);
  manager.update(near);
  assert.equal(count(), fallbackDraws);
  await new Promise(resolve => setImmediate(resolve));
  const { scene: landmarks } = await loaded;
  manager.update(near);
  assert.equal(landmarks.parent, built.node);
  assert.equal(landmarks.children.length, names.length + 1);
  assert.ok(count() <= fallbackDraws + 2, 'fallback or plate drawn twice');
  // zero-hitch temporarily hides a new GLB while its shaders are compiling.
  Object.defineProperty(landmarks, 'visible', { configurable: true, get: () => false, set() {} });
  manager.update(near);
  assert.equal(count(), fallbackDraws);
  delete landmarks.visible;
  manager.update(near);
  for (const name of [...names, gate.name]) {
    const o = landmarks.children.find(m => m.userData.campusSite === name);
    assert.ok(o.isMesh && !Array.isArray(o.material));
    const g = o.geometry, position = g.attributes.position;
    const b = zone.buildings.find(v => v.n === name);
    if (b) {
      const fp = built.footprints.find(f => f.name === name);
      assert.ok(Math.abs(o.position.y - (fp.top - b.h - 1)) < 1e-5);
      // Every original plan vertex must survive in the detailed model.
      const plan = new Set();
      for (let i = 0; i < position.count; i++) {
        if (position.getY(i) < 0) plan.add(position.getX(i).toFixed(1) + ',' + position.getZ(i).toFixed(1));
      }
      let footprintArea2 = 0, roofArea2 = 0;
      for (let i = 0; i < b.p.length; i += 2) {
        assert.ok(plan.has(b.p[i].toFixed(1) + ',' + b.p[i + 1].toFixed(1)), name + ' footprint');
        const j = (i + 2) % b.p.length;
        footprintArea2 += b.p[i] * b.p[j + 1] - b.p[j] * b.p[i + 1];
      }
      // The complete plan must be covered from above with back-face culling on.
      for (let i = 0; i < g.index.count; i += 3) {
        const [a, b1, c] = g.index.array.subarray(i, i + 3);
        if ([a, b1, c].some(j => Math.abs(position.getY(j) - b.h) > .001)) continue;
        const x = position.getX(a), z = position.getZ(a);
        roofArea2 += (position.getZ(b1) - z) * (position.getX(c) - x) - (position.getX(b1) - x) * (position.getZ(c) - z);
      }
      assert.ok(roofArea2 + .1 >= Math.abs(footprintArea2), name + ' roof winding');
    }
    assert.ok(g.attributes.uv.array.some((v, i) => i % 2 === 0 && v > .1));
    const shader = { ...THREE.ShaderLib.standard, uniforms: {} };
    o.material.onBeforeCompile(shader);
    assert.equal(shader.uniforms.gpN, nightUniform);
    assert.ok(shader.vertexShader.includes('gpLight=uv;') && shader.fragmentShader.includes('gpN*gpLight.x'));
  }
  manager.setCutaway(true);
  manager.update(near);
  assert.ok(!landmarks.visible && count() === fallbackDraws);
  manager.setCutaway(false);
  manager.update(far);
  assert.ok(!landmarks.visible && count() === fallbackDraws);
  manager.update(near);
  assert.ok(landmarks.visible);
  assert.equal(requests, previous + 1);
  let disposed = 0;
  for (const o of landmarks.children) o.geometry.addEventListener('dispose', () => disposed++);
  manager.dispose();
  assert.equal(disposed, names.length + 1);
  assert.equal(coll.extra.length, 0);
  console.log('[PASS]', id, bytes.length, 'bytes,', info.totalTriangleCount, 'triangles, gate clearance >=', clearance.toFixed(2), 'm');
}

// The monument and the real UOS buildings share the interrupted loader.
// The test gate needs no image decoder in Node.
const sample = json('zones/uos.json');
const [lon, lat] = sample.origin;
const gateFile = 'test-gate.glb';
const files = [gateFile,sample.detail.model];
const fetchLocal = globalThis.fetch, wait = globalThis.setTimeout;
const load = LocalLoader.prototype.loadAsync;
for (const leave of [true,false]) {
  const calls = [], pending = [], timers = [];
  let manager;
  try {
    globalThis.fetch = async file => file === 'zones/uos.json'
      ? { ok:true, json:() => ({ ...sample, monuments:[{ model:gateFile }] }) }
      : fetchLocal(file);
    LocalLoader.prototype.loadAsync = function(file) {
      const first = !calls.includes(file);
      calls.push(file);
      if (first) return Promise.reject(Error('interrupted'));
      const task = file === gateFile
        ? Promise.resolve({ scene:new THREE.Group().add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial())) })
        : load.call(this,file);
      pending.push(task);
      return task;
    };
    globalThis.setTimeout = (run, delay, ...args) => {
      if (delay >= 1000) return timers.push(run);
      return wait(run,delay,...args);
    };
    manager = createZoneManager(new THREE.Scene(), [], null, { origin:{ lon,lat,kx:88000,kz:111000 } });
    await manager.ensureAt(0,0);
    const near = {x:0,z:0}, root = manager.get('uos').procBuilt.node;
    manager.update(near);
    await new Promise(done => setImmediate(done));
    assert.deepEqual(calls,files);
    assert.equal(timers.length,2);
    if (leave) manager.dispose();
    globalThis.setTimeout = wait;
    for (const retry of timers) retry();
    await new Promise(done => setImmediate(done));
    assert.deepEqual(calls,leave ? files : files.concat(files));
    const models = await Promise.all(pending);
    await new Promise(done => setImmediate(done));
    if (!leave) {
      manager.update(near);
      assert.equal(models.length,2);
      for (const { scene } of models) assert.equal(scene.parent,root);
      assert.equal(calls.length,4);
    }
  } finally {
    if (!leave) manager?.dispose();
    globalThis.fetch = fetchLocal;
    globalThis.setTimeout = wait;
    LocalLoader.prototype.loadAsync = load;
  }
}
console.log('[PASS] Campus gate and detailed buildings retry once and stop on eviction');
