// All moving parts as one skinned mesh, one bone for each part, so that they cost one draw.
import { nightMap } from '../night-map.js';
const { hypot, max } = Math;

/** @param from { id of a model: its place from the middle of the mesh } */
export function createMesh(THREE, { head: { n, parts }, pos: raw, normal, color, index }, from, [X, Y, Z]) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), bone = new Uint8Array(n * 4), weight = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) pos[3 * i + k] = raw[4 * i + k] / 100; weight[4 * i] = 255; }
  parts.forEach(({ verts: [a, b] }, i) => { for (let v = a; v < b; v++) bone[4 * v] = i; });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true)); geo.setAttribute('color', new THREE.BufferAttribute(color, 4, true));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4, true)); geo.setIndex(new THREE.BufferAttribute(index, 1));
  const night = nightMap(THREE, geo, n), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .05, emissive: 0xffffff, emissiveMap: night, emissiveIntensity: 0 }), mesh = new THREE.SkinnedMesh(geo, mat);
  const bones = parts.map(() => { const b = new THREE.Object3D(); b.isBone = true; b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
  mesh.name = 'everland-rides'; mesh.position.set(X, Y, Z); mesh.updateMatrixWorld(true); mesh.matrixAutoUpdate = false; mesh.castShadow = mesh.receiveShadow = true;
  mesh.bindMode = 'detached'; mesh.bind(new THREE.Skeleton(bones, parts.map(() => new THREE.Matrix4())), new THREE.Matrix4());
  const mid = Object.values(from).reduce((a, p) => a.map((v, i) => v + p[i] / Object.keys(from).length), [0, 0, 0]), round = max(...Object.values(from).map(p => hypot(...p.map((v, i) => v - mid[i])))) + 190;
  geo.boundingSphere = mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(...mid), round); mesh.computeBoundingSphere = () => {}; mesh.visible = false;

  const names = Object.fromEntries(parts.map((p, i) => [p.name, i])), V = new THREE.Vector3(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), NONE = new THREE.Vector3(.001, .001, .001);
  return {
    mesh, light(v) { mat.emissiveIntensity = v; },
    put(name, [x, y, z], q, hidden) { const b = bones[names[name]]; b.matrixWorld.compose(V.set(x, y, z), Q.set(...q), hidden ? NONE : ONE); b.matrix.copy(b.matrixWorld); },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); night.dispose(); mesh.skeleton.dispose(); },
  };
}
