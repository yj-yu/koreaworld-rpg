import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../src/three-ns.js';
import { createRooftopProps } from '../src/props/rooftop-props.js';
import { ChunkCollider } from '../src/streamer.js';

const fileGroups = [
  ['roof-helipad', 'roof-hvac-tower', 'roof-crown-frame'],
  ['apt-gable-crown', 'building-glass-canopy', 'commercial-awning', 'hanok-gate'],
  ['highway-gantry', 'curve-chevron', 'road-delineator'],
  ['seoul-bollard-fence', 'seoul-hydrant', 'seoul-tree-grate', 'ddareungi-station'],
  ['park-pavilion', 'park-bench-lamp', 'apt-gate', 'villa-stair-entry'],
  ['seoul-convenience-front', 'seoul-rooftop-sign', 'seoul-subway-totem', 'seoul-crosswalk-shade'],
  ['bike-rack', 'parcel-locker', 'sedge-planter', 'seoul-vent-grate', 'seoul-signal-box', 'seoul-postbox'],
  ['hanriver-railing', 'hanriver-shade-pergola', 'hanriver-ramen-kiosk'],
  ['school-yard'],
];
const names = fileGroups.flat();
const pts = [[-70, 0], [70, 0], [140, 40]];
const road = { c: 1, w: 18, pts };
const roadSegs = pts.slice(1).map(([bx, bz], i) => ({ c: 1, w: 18, ax: pts[i][0], az: pts[i][1], bx, bz }));
const manifest = { origin: { lat: 37.56, lon: 126.98, kx: 88000, kz: 111000 } };
const coll = new ChunkCollider();
const scene = new THREE.Scene();
const camera = { x: 0, z: 0 };
let low = false;
const opts = {
  scene, manifest, coll, heightAt: () => 0, isLowSpec: () => low,
  streamer: { committedCount: 1, roadSegsAround: () => roadSegs, roadWaysAround: () => [road] },
};
const originalFetch = globalThis.fetch, originalWarn = console.warn;
const warnings = [];
let props, pending;
try {
  console.warn = (...args) => warnings.push(args);
  globalThis.fetch = async path => {
    if (path === 'data/ddareungi-parks.json') return new Response('{ invalid JSON');
    if (path === 'data/seoul-parks.json') {
      const { lat, lon, kz } = manifest.origin;
      const center = [lat - 60 / kz, lon];
      return Response.json([{ c: center, p: [], b: [[...center, 0]] }]);
    }
    if (path === 'data/hanriver-parks.json') {
      const { lat, lon, kx, kz } = manifest.origin;
      const pt = (x, z, yaw = 0) => [lat - z / kz, lon + x / kx, yaw];
      return Response.json([{ id: 'test-han', name: '테스트 한강공원', c: [lat + 60 / kz, lon], r: [pt(-20, -60)], g: [pt(0, -60)], k: [pt(20, -60)] }]);
    }
    if (path.endsWith('.glb')) {
      const data = await readFile(new URL('../public/models/' + path.split('/').at(-1), import.meta.url));
      return new Response(data);
    }
    return new Response(await readFile(new URL('../public/' + path, import.meta.url)));
  };
  props = createRooftopProps(opts);
  await props.readyPromise;
  assert.equal(warnings.length, 1);
  assert.deepEqual(scene.children.map(mesh => mesh.name).sort(), [...names].sort());
  for (const mesh of scene.children) {
    assert.ok(mesh.isInstancedMesh && mesh.geometry.index.count > 0, mesh.name);
    assert.ok(mesh.geometry.getAttribute('color').count === mesh.geometry.getAttribute('position').count, mesh.name);
    assert.ok(Number.isFinite(mesh.geometry.boundingSphere.radius), mesh.name);
  }

  props.update(1, camera, 'night');
  const gantry = scene.getObjectByName('highway-gantry');
  const guardrail = scene.getObjectByName('road-delineator');
  assert.ok(gantry.count > 0 && guardrail.count > 0);
  assert.equal(coll.push({ x: 0, z: 0 }, .3, .5), null, 'gantry lane must stay open');
  assert.ok(coll.push({ x: .1, z: 10.2 }, .3, .5), 'gantry leg blocks movement');
  const origin = new THREE.Vector3(), matrix = new THREE.Matrix4();
  guardrail.getMatrixAt(0, matrix);
  origin.set(.1, 0, 0).applyMatrix4(matrix);
  assert.ok(coll.push({ x: origin.x, z: origin.z }, .3, .5), 'guardrail blocks movement');
  assert.ok(scene.getObjectByName('park-bench-lamp').visible);
  assert.ok(coll.push({ x: -.28, z: 59.9 }, .3, .5), 'park bench blocks movement');
  for (const name of ['bike-rack', 'parcel-locker', 'sedge-planter', 'seoul-postbox', 'hanriver-railing', 'hanriver-shade-pergola', 'hanriver-ramen-kiosk']) {
    const m = scene.getObjectByName(name);
    assert.ok(m.count > 0 && m.visible, `${name} should place cleanly`);
    m.getMatrixAt(0, matrix);
    origin.set(0, 0, 0).applyMatrix4(matrix);
    assert.ok(coll.push({ x: origin.x, z: origin.z }, .3, .5), `${name} blocks movement`);
  }
  for (let i = 0; i < 4; i++) props.update(1, { x: 170 * (i % 2), z: 0 }, 'night');
  assert.equal(scene.children.length, names.length, 'rebuild reuses instance batches');
  assert.ok(scene.children.every(mesh => mesh.count <= 200 && mesh.visible === (mesh.count > 0)));
  low = true;
  props.update(1, camera, 'night');
  assert.equal(scene.children.filter(mesh => mesh.visible).length, 0);
  assert.equal(coll.propObstacles, null, 'hidden low-spec props cannot block movement');
  low = false;
  props.update(1, camera, 'night');
  assert.ok(coll.propObstacles.length > 0);

  const disposed = new Map();
  const resources = new Set(scene.children.flatMap(mesh => [mesh, mesh.geometry, mesh.material]));
  for (const resource of resources) resource.addEventListener('dispose', () => disposed.set(resource, (disposed.get(resource) || 0) + 1));
  props.dispose();
  props.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(coll.propObstacles, null);
  assert.equal(disposed.size, resources.size);
  assert.ok([...disposed.values()].every(count => count === 1));

  const load = globalThis.fetch;
  globalThis.fetch = async path => path.endsWith('highway-gantry.glb') ? new Response(null, { status: 404 }) : load(path);
  const partial = createRooftopProps(opts);
  try {
    await partial.readyPromise;
    assert.equal(scene.getObjectByName('highway-gantry'), undefined);
    assert.ok(scene.getObjectByName('road-delineator'));
  } finally {
    partial.dispose();
  }
  pending = createRooftopProps(opts);
  pending.dispose();
  await pending.readyPromise;
  assert.equal(scene.children.length, 0, 'late GLB completions must not attach to the scene');
} finally {
  props?.dispose();
  pending?.dispose();
  globalThis.fetch = originalFetch;
  console.warn = originalWarn;
}
console.log('[PASS] Push7/9/10 and R04–R06 GLBs, failure isolation, instance lifecycle and collision footprints');
