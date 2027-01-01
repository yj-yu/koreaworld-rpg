import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { MeshStandardMaterial, ShaderLib, Vector3 } from 'three';
import { prepareLandmarkMaterial } from '../src/surface-highlights.js';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { decodeChunk } from '../src/chunk-decode.js';
import { heightAt } from '../scripts/bake-props.mjs';

const load = name => JSON.parse(readFileSync('public/' + name + '.json'));
const { meta } = load('data/landmarks-meta'), { origin } = load('chunks/manifest');
const { landmarkDemY, heroLandmarks } = load('data/world-static'), en = load('i18n/en');
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);

for (const [id, chunk, height, n] of [
  ['youngpoong-jonggak', '0_-1', 88, 12],
  ['donga-media-center', '-1_-1', 103, 33]
]) {
  const { buildings } = decodeChunk(readFileSync('public/chunks/c_' + chunk + '.bin'));
  const candidates = buildings.filter(b => b.h === height && b.pts.length === 2 * n);
  assert.equal(candidates.length, 1, id + ': footprint changed');
  const p = candidates[0].pts;
  const polygon = Array.from({ length: n }, (_, i) => [p[i*2], p[i*2+1]]);
  const matches = meta.filter(a => a.id === id);
  assert.equal(matches.length, 1, id + ': missing or duplicate facade');
  const [asset] = matches, manifest = JSON.parse(readFileSync('contributions/assets/' + id + '.json'));
  assert.equal(manifest.name, en[asset.name] + ' (' + asset.name + ')');
  assert.deepEqual(manifest.files, [asset.glb]);
  assert.ok(asset.inline && asset.approxFacade && asset.approxDims && !asset.far && !asset.coll.length);
  assert.ok(!heroLandmarks.some(a => a.id === id), id + ': preserve existing collidable building');
  const cx = (asset.lon - origin.lon) * origin.kx, cz = (origin.lat - asset.lat) * origin.kz;
  const center = heightAt(cx, cz);
  const floor = Math.min(center, polygon.reduce((s, pt) => s + heightAt(...pt)/n, 0));
  assert.ok(Math.abs(landmarkDemY[id] - center) < 0.02);
  assert.ok(Math.abs(center + (asset.yOff || 0) - floor) < 0.02, id + ': incorrect roof alignment');
  const bytes = readFileSync('public/' + asset.glb);
  const root = (await io.readBinary(bytes)).getRoot();
  assert.equal(root.listTextures().length, 0);
  assert.equal(root.listMaterials().filter(m => m.getEmissiveFactor()[0] > 0).length, 1);
  if (id === 'youngpoong-jonggak') {
    const surfaces = new Map();
    for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) {
      const material = p.getMaterial(), uv = p.getAttribute('TEXCOORD_0');
      assert.equal(uv.getCount(), p.getAttribute('POSITION').getCount());
      assert.ok(uv.getNormalized());
      const shader = { fragmentShader: ShaderLib.standard.fragmentShader };
      const m = new MeshStandardMaterial({ name: material.getName() });
      prepareLandmarkMaterial(m);
      m.onBeforeCompile(shader);
      assert.ok(Object.hasOwn(m.defines, 'USE_UV'));
      assert.ok(shader.fragmentShader.includes('totalEmissiveRadiance *= recess'));
      assert.ok(shader.fragmentShader.includes('directSpecular *= gain'));
      m.dispose();
      // Each indexed triangle belongs entirely to one finish. No interpolated
      // material boundaries on long strips at the corners.
      const indices = p.getIndices().getArray(), packed = uv.getArray();
      const finish = i => [0,128].includes(packed[2*i]) ? 'pane' : ({156:'atrium',184:'atrium',192:'metal',255:'stone'})[packed[2*i]];
      for (let j=0; j<indices.length; j+=3) {
        const key = finish(indices[j]);
        assert.ok(key && key === finish(indices[j+1]) && key === finish(indices[j+2]));
        surfaces.set(key, (surfaces.get(key) || 0) + 1);
      }
      if (material.getName() === 'JonggakStone') assert.ok(material.getRoughnessFactor() >= .66);
    }
    assert.equal(surfaces.get('atrium'), 8, 'four sloped glazed returns');
    assert.equal(surfaces.get('pane'), 52 * 20 * 2);
    assert.ok(surfaces.get('metal') >= 2 * 12 * 6 * 2 && surfaces.get('stone') > 0);
  }
  let tris = 0, draws = 0;
  // Check actual decoded vertices, including glTF quantization transforms. Keep
  // both skins close to the building, above shop doors, below the roof signs.
  for (const node of root.listNodes()) for (const prim of node.getMesh().listPrimitives()) {
    const pos = prim.getAttribute('POSITION'), mat = node.getWorldMatrix();
    // With back-face culling, a reversed underside vanishes from the
    // pavement even if all window positions and lit areas still match.
    const normal = prim.getAttribute('NORMAL'), indices = prim.getIndices();
    const vertex = i => new Vector3().fromArray(pos.getElement(indices.getScalar(i), []));
    let reversed = 0;
    for (let i = 0; i < indices.getCount(); i += 3) {
      const a = vertex(i), face = vertex(i+1).sub(a).cross(vertex(i+2).sub(a));
      const front = new Vector3().fromArray(normal.getElement(indices.getScalar(i), []));
      if (face.dot(front) <= 0) reversed++;
    }
    assert.equal(reversed, 0, node.getName() + ': triangles turned away from the surface normal');
    draws++;
    tris += prim.getIndices().getCount()/3;
    for (let i = 0; i < pos.getCount(); i++) {
      const q = pos.getElement(i, []);
      const coord = j => mat[j]*q[0] + mat[j+4]*q[1] + mat[j+8]*q[2] + mat[j+12];
      const x = cx + coord(0), y = coord(1), z = cz + coord(2);
      assert.ok(y >= 4.7 && y <= height - 2, id + ': blocked ground floor or roof');
      const distance = Math.min(...polygon.map(([a,b], j) => {
        const next = polygon[(j+1)%n], dx = next[0]-a, dz = next[1]-b;
        const u = Math.max(0, Math.min(1, ((x-a)*dx + (z-b)*dz) / (dx*dx + dz*dz)));
        return Math.hypot(x-a-u*dx, z-b-u*dz);
      }));
      assert.ok(distance > 0.08 && distance < 0.58, id + ': facade detached from chunk (' + distance + ' m)');
    }
  }
  assert.ok(tris < 8700 && draws === 2 && bytes.length <= 330 * 1024);
  assert.ok(gzipSync(bytes).length <= 116000);
  console.log('[PASS]', id, tris, 'triangles,', bytes.length, 'bytes');
}
