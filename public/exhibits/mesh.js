// One mesh for a whole place: every exhibit, gangway and board in one draw. The boards take their face from a small picture, all else its corner colours.
const NONE = 65535; // no picture on this corner

/** o: sculpt().done(), faces: [[first triangle of a quad, [u0, v0, u1, v1]], ...] */
export function uvOf(o, faces) {
  const uv = new Uint16Array(o.n * 2).fill(NONE);
  for (const [t, [u0, v0, u1, v1]] of faces) [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]].forEach(([u, v], i) => { uv[(t * 3 + i) * 2] = u * 65000; uv[(t * 3 + i) * 2 + 1] = v * 65000; });
  return uv;
}
export function siteMaterial(THREE, map) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .08, envMapIntensity: .55, map });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'if (vMapUv.x < .995) diffuseColor.rgb *= pow(texture2D(map, vMapUv * 1.0082308).r, 2.2) * vec3(.9, .97, 1.);'); };
  m.customProgramCacheKey = () => 'exhibits-2';
  return m;
}
export function siteMesh(THREE, o, faces, material, name, x, z) {
  const g = new THREE.BufferGeometry(), A = THREE.BufferAttribute;
  g.setAttribute('position', new A(o.p, 3)); g.setAttribute('normal', new A(o.v, 4, true)); g.setAttribute('color', new A(o.c, 4, true)); g.setAttribute('uv', new A(uvOf(o, faces), 2, true));
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, material);
  mesh.name = name; mesh.position.set(x, 0, z); mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
