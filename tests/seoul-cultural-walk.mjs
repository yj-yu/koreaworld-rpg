// Exercise the distributed GLBs with the game's decoder, including placement
// relative to walkable passages and the distant skyline.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getBounds, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix4, Ray, Vector3 } from 'three';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';

const read = path => readFileSync('public/' + path);
const { meta, farShapes } = JSON.parse(read('data/landmarks-meta.json'));
const { heroLandmarks } = JSON.parse(read('data/world-static.json'));
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

// Probe the finished surface in local metres, after quantization and transforms.
function sections(scene) {
  const parts = [];
  scene.traverse(node => {
    const world = new Matrix4().fromArray(node.getWorldMatrix());
    for (const p of node.getMesh()?.listPrimitives() ?? []) {
      const pos = p.getAttribute('POSITION');
      const verts = Array.from({ length: pos.getCount() }, (_, i) =>
        new Vector3(...pos.getElement(i, [])).applyMatrix4(world));
      parts.push({ verts, idx: p.getIndices().getArray() });
    }
  });
  return (from, to) => {
    const dir = to.clone().sub(from);
    const length = dir.length();
    const ray = new Ray(from, dir.normalize()), hit = new Vector3();
    for (const { verts, idx } of parts) {
      for (let i = 0; i < idx.length; i += 3) {
        if (ray.intersectTriangle(verts[idx[i]], verts[idx[i+1]], verts[idx[i+2]], false, hit)
          && hit.distanceTo(from) <= length) return true;
      }
    }
    return false;
  };
}

function checkGate(through, coll) {
  const c = Math.cos(.4355), s = Math.sin(.4355);
  const court = (x, y, z) => new Vector3(1.98 + c*x + s*z, y, 5.065 - s*x + c*z);
  // Project the narrow piers onto the gate axis. A full-width collider here
  // would make open arches impassable even if their mesh is hollow.
  const spans = [];
  for (const { pts } of coll) {
    const z = pts.map(([x, z]) => s*(x-1.98) + c*(z-5.065));
    if (Math.min(...z) > 29.68 || Math.max(...z) < 29.68) continue;
    const x = pts.map(([x, z]) => c*(x-1.98) - s*(z-5.065));
    spans.push([Math.min(...x), Math.max(...x)]);
  }
  const blocked = (x, r) => spans.some(([lo, hi]) => lo < x+r && hi > x-r);
  const solid = (x, y) => through(court(x, y, 31), court(x, y, 28));
  for (const x of [-2.645, 0, 2.645]) {
    assert.ok(!blocked(x, .55) && !solid(x, 1.65) && solid(x, 3.1), 'arched passage ' + x);
  }
  for (const x of [-3.8925, -1.3975, 1.3975, 3.8925]) {
    assert.ok(blocked(x, 0) && solid(x, 1.2), 'gate pier ' + x);
  }
  for (const [bottom, top] of [[4.3, 6], [7, 9], [11, 13]]) {
    assert.ok(through(court(.2, bottom, 5.63), court(.2, top, 5.63)), 'swept roof at ' + bottom);
  }
}

const budgets = {
  'church-anglican': 2, 'church-jeongdong': 2, 'church-yakhyeon': 2,
  'sejong-center': 5, 'seoul-museum-of-history': 4, 'sema-seosomun': 3, 'palace-hwangudan': 2,
};
for (const [id, maxCalls] of Object.entries(budgets)) {
  const entry = meta.find(m => m.id === id);
  const { h } = heroLandmarks.find(m => m.id === id);
  assert.ok(entry.approxDims && entry.approxFacade && entry.far, id);
  const bytes = read(entry.glb);
  const scene = (await io.readBinary(bytes)).getRoot().getDefaultScene();
  const { min, max } = getBounds(scene);
  const top = Math.max(...farShapes[id].map(s => s[2] + s[s[0] === 'f' ? 8 : 5]));
  assert.ok(min[1] < 0 && Math.abs(max[1] - h) < 1 && Math.abs(top - max[1]) < 2, id);
  let triangles = 0, calls = 0, lights = 0;
  scene.traverse(node => {
    for (const p of node.getMesh()?.listPrimitives() ?? []) {
      const mat = p.getMaterial();
      if (mat.getEmissiveFactor().some(x => x > 0)) lights++;
      for (const info of [mat.getEmissiveTextureInfo(), mat.getBaseColorTextureInfo()]) {
        if (info) assert.ok(p.getAttribute('TEXCOORD_' + info.getTexCoord()), id);
      }
      triangles += p.getIndices().getCount() / 3;
      calls++;
    }
  });
  console.log(id, { triangles, calls, bytes: bytes.length });
  assert.ok(lights > 0 && calls <= maxCalls && triangles < 30000 && bytes.length < 450000, id);
  if (id === 'palace-hwangudan') checkGate(sections(scene), entry.coll);
  if (id === 'sejong-center') {
    const through = sections(scene);
    for (let i = -5; i <= 5; i++) {
      const z = .22 + i*3.4;
      assert.equal(through(new Vector3(54, 9, z), new Vector3(49, 9, z)),
        i % 2 !== 0, 'six columns with open bays');
    }
  }
  if (id === 'seoul-museum-of-history') {
    const through = sections(scene);
    // Tram 381, southeast of the museum. The plinth and vehicle share one
    // rotated footprint. Check the carriage at two points along the track.
    const c = Math.cos(.66), s = Math.sin(.66);
    for (const t of [-4, 4]) {
      const x = 66.5 + t*c, z = 61.7 - t*s;
      const u = c*x - s*z, v = s*x + c*z;
      assert.ok(entry.coll.some(shape => Array.isArray(shape) && shape[5] === .66 &&
        shape[0] < u && u < shape[1] && shape[2] < v && v < shape[3]), 'tram base');
      assert.ok(through(new Vector3(x, 3, z), new Vector3(x, 0, z)), 'tram roof');
    }
  }
}

// A tree's x/z offset uses world axes even when the building itself is rotated.
const origin = JSON.parse(read('chunks/manifest.json')).origin;
const nodes = new Set();
const rows = readFileSync('data/palaces/courtyard-trees.csv', 'utf8').trim().split(/\r?\n/).slice(1);
for (const row of rows) {
  const [id, ref, lat, lon, input] = row.split(',');
  const m = meta.find(m => m.id === id);
  const anchor = heroLandmarks.find(h => h.id === id);
  assert.ok(!nodes.has(ref), 'duplicate tree ' + ref);
  nodes.add(ref);
  const x = (Number(lon) - anchor.lon) * origin.kx;
  const z = (anchor.lat - Number(lat)) * origin.kz;
  assert.equal(m.treePts.filter(([u, v, h]) =>
    Math.hypot(u - x, v - z) < .01 && h === Number(input)).length, 1, id + ' ' + ref);
}
assert.equal(nodes.size, 52);
