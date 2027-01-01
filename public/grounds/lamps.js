// The light of the floodlights on the grass on the evening of a match or of training: one see-through sheet over the field that adds light, brightest in the middle.
// ESTIMATED: strength and colour. The masts and their lamps belong to the models.
export function createWash(THREE, at, kind) {
  const RINGS = 5;
  const SIDES = 28;
  const [long, wide, u0, up] = kind === 'baseball' ? [78, 78, 48, .5] : [66, 47, 0, .09];
  const pos = [];
  const col = [];
  const put = (ring, k) => {
    const a = k / SIDES * 2 * Math.PI;
    const r = ring / RINGS;
    const [x, z] = at.flat(u0 + Math.cos(a) * long * r, Math.sin(a) * wide * r);
    const light = (1 - r ** 4) * .3;
    pos.push(x, up, z);
    col.push(light * .8, light, light * .62);
  };
  for (let ring = 0; ring < RINGS; ring++) {
    for (let k = 0; k < SIDES; k++) for (const [i, j] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) put(ring + i, k + j);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  geometry.computeBoundingSphere();
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'ground-floodlight';
  mesh.raycast = () => {};
  mesh.visible = false;
  return { mesh, dispose() { mesh.removeFromParent(); geometry.dispose(); material.dispose(); } };
}
