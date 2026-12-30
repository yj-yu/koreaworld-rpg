// The model of an observatory as three meshes, straight from its GLB: what the landmark manager puts into the near group.
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

export async function readModel(id) {
  const doc = await io.read(fileURLToPath(new URL(`../../public/models/heroes/${id}.glb`, import.meta.url)));
  const group = new THREE.Group();
  doc.getRoot().listScenes()[0].traverse(node => {
    for (const p of node.getMesh()?.listPrimitives() || []) {
      const pos = p.getAttribute('POSITION');
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos.getArray().slice(), 3, pos.getNormalized()));
      geo.setIndex(new THREE.BufferAttribute(new Uint32Array(p.getIndices().getArray()), 1));
      const mesh = new THREE.Mesh(geo);
      new THREE.Matrix4().fromArray(node.getWorldMatrix()).decompose(mesh.position, mesh.quaternion, mesh.scale);
      group.add(mesh);
    }
  });
  return group;
}
/** Corners of all triangles that still have an area, in the frame of the model */
export function corners(group) {
  const all = [];
  const v = new THREE.Vector3();
  for (const mesh of group.children) {
    mesh.updateMatrix();
    const { index, attributes: { position } } = mesh.geometry;
    for (let i = 0; i < index.count; i += 3) {
      const t = [0, 1, 2].map(k => index.getX(i + k));
      if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
      all.push(t.map(k => v.fromBufferAttribute(position, k).applyMatrix4(mesh.matrix).toArray()));
    }
  }
  return all;
}
