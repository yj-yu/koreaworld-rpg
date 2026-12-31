// Model-local probes on the final quantized geometry, including all the
// matte and emissive parts. The packed meshes draw a prefix at low detail.
import { Matrix4, Ray, Vector3 } from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import assert from 'node:assert/strict';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

export async function readParts(id) {
  const doc = await io.read('public/models/heroes/'+id+'.glb');
  const parts = [];
  for (const node of doc.getRoot().listNodes()) {
    if (!node.getMesh()) continue;
    const matrix = new Matrix4().fromArray(node.getWorldMatrix());
    const { standardCount, everyDevice } = node.getExtras();
    assert.equal(everyDevice,true,id+' close view on mobile');
    for (const p of node.getMesh().listPrimitives()) {
      const attr = p.getAttribute('POSITION'), indices = p.getIndices().getArray();
      const vertices = Array.from({length:attr.getCount()}, (_,i) =>
        new Vector3().fromArray(attr.getElement(i,[])).applyMatrix4(matrix));
      assert.ok(standardCount > 0 && standardCount <= indices.length && standardCount % 3 === 0);
      parts.push({vertices,indices,standardCount});
    }
  }
  assert.ok(parts.some(p => p.standardCount < p.indices.length));
  return parts;
}

export async function readSurfaces(id) {
  const parts = await readParts(id);
  return (x,y,z,dx,dy,dz,low=false) => {
    const ray = new Ray(new Vector3(x,y,z),new Vector3(dx,dy,dz)), hit = new Vector3();
    let nearest = Infinity;
    for (const {vertices:v, indices:t, standardCount} of parts) {
      const end = low ? standardCount : t.length;
      for (let i=0; i<end; i+=3) {
        if (ray.intersectTriangle(v[t[i]],v[t[i+1]],v[t[i+2]],false,hit))
          nearest = Math.min(nearest, hit.distanceTo(ray.origin));
      }
    }
    return nearest;
  };
}
