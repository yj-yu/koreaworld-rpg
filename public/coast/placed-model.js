// A static survey may have a model already in the collection. Read the
// project's GLB with its usual loader, in the shared scenery worker. Keep
// a single set of indices across the fitted footing and the model itself.
// Limited to opaque local artwork without textures, skinning or animation.
async function open(THREE, url) {
  globalThis.__koopGL ??= THREE.loaderTypes;
  const [{ GLTFLoader }, response] = await Promise.all([import('../lib/gltf-loader.js'), fetch(url)]);
  if (!response.ok) throw new Error('Missing regional model ' + response.status);
  const { scene } = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '');
  return scene;
}

export async function place(THREE, { mesh, url, at, angle }) {
  const body = await open(THREE, url);
  const parts = [mesh];
  try {
    // Apply the same rigid survey frame as the wall and step layout. Keep
    // world X/Z off the float grid until the packet reaches the scene.
    body.position.fromArray(at);
    body.rotation.y = angle;
    body.updateMatrixWorld(true);
    let vertices = mesh.geometry.attributes.position.count, corners = mesh.geometry.index.count;
    body.traverse(o => {
      if (!o.isMesh) return;
      const { material: m, geometry: g } = o;
      if (!g.index || !g.attributes.normal || m.transparent || !m.isMeshStandardMaterial || m.map
          || m.metalness || o.isSkinnedMesh || o.isInstancedMesh || m.emissive.getHex()) throw new Error('Unsupported local finish');
      vertices += g.attributes.position.count;
      corners += g.index.count;
      parts.push(o);
    });
    if (vertices > 65535 || corners > 39000 || parts.length === 1) throw new Error('Regional mesh outside local budget');
    const position = new Float32Array(3 * vertices), normal = new Int8Array(3 * vertices);
    const color = new Uint8Array(3 * vertices), finish = new Uint8Array(vertices);
    const index = new Uint16Array(corners);
    const p = new THREE.Vector3(), n = new THREE.Matrix3();
    let v = 0, j = 0;
    for (const o of parts) {
      const g = o.geometry, a = g.attributes, m = o.material;
      const paint = m.vertexColors && a.color;
      const t = o === mesh ? null : o.matrixWorld;
      if (t) n.getNormalMatrix(t);
      for (const i of g.index.array) index[j++] = i + v;
      for (let i = 0; i < a.position.count; i++, v++) {
        p.fromBufferAttribute(a.position, i);
        if (t) p.applyMatrix4(t);
        p.y -= mesh.position.y;
        p.toArray(position, 3 * v);
        p.fromBufferAttribute(a.normal, i);
        if (t) p.applyNormalMatrix(n);
        normal[3*v] = Math.round(127*p.x);
        normal[3*v+1] = Math.round(127*p.y);
        normal[3*v+2] = Math.round(127*p.z);
        color[3*v] = Math.round(255*m.color.r*(paint ? paint.getX(i) : 1));
        color[3*v+1] = Math.round(255*m.color.g*(paint ? paint.getY(i) : 1));
        color[3*v+2] = Math.round(255*m.color.b*(paint ? paint.getZ(i) : 1));
        finish[v] = Math.round(255*m.roughness);
      }
    }
    const g = mesh.geometry;
    g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(color, 3, true));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.computeBoundingSphere();
    return finish;
  } finally {
    body.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  }
}
