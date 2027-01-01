// All moving parts as one skinned mesh, one bone for each part, so that they cost one draw.
import { geometry } from '../geometry.js';
import { HUNG } from './tours.js';
const { hypot, max } = Math;

/** @param from { id of a model: its place from the middle of the mesh } */
export function createMesh(THREE, file, from, [X, Y, Z]) {
  const { parts } = file.head, { geo, night } = geometry(THREE, file);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .05, emissive: 0xffffff, emissiveMap: night, emissiveIntensity: 0 }), mesh = new THREE.SkinnedMesh(geo, mat);
  const bones = parts.map(() => { const b = new THREE.Object3D(); b.isBone = true; b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
  mesh.name = 'everland-rides'; mesh.position.set(X, Y, Z); mesh.updateMatrixWorld(true); mesh.matrixAutoUpdate = false; mesh.castShadow = mesh.receiveShadow = true;
  mesh.bindMode = 'detached'; mesh.bind(new THREE.Skeleton(bones, parts.map(() => new THREE.Matrix4())), new THREE.Matrix4());
  const mid = Object.values(from).reduce((a, p) => a.map((v, i) => v + p[i] / Object.keys(from).length), [0, 0, 0]), round = max(...Object.values(from).map(p => hypot(...p.map((v, i) => v - mid[i])))) + 260;
  geo.boundingSphere = mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(...mid), round); mesh.computeBoundingSphere = () => {}; mesh.visible = false;
  // The parts from HUNG on hang high above the ground or are thin as a rope. They come last in the file and cast no shadow, which saves drawing them twice.
  const first = parts.find(p => p.name.startsWith(HUNG))?.verts[0], order = geo.index.array, solid = first == null ? -1 : order.findIndex(v => v >= first);
  if (solid > 0) { mesh.onBeforeShadow = () => geo.setDrawRange(0, solid); mesh.onAfterShadow = () => geo.setDrawRange(0, Infinity); }

  const names = Object.fromEntries(parts.map((p, i) => [p.name, i])), V = new THREE.Vector3(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), NONE = new THREE.Vector3(.001, .001, .001);
  return {
    mesh, light(v) { mat.emissiveIntensity = v; },
    put(name, [x, y, z], q, hidden) { const b = bones[names[name]]; b.matrixWorld.compose(V.set(x, y, z), Q.set(...q), hidden ? NONE : ONE); b.matrix.copy(b.matrixWorld); },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); night.dispose(); mesh.skeleton.dispose(); },
  };
}
