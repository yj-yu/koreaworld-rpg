// The first thing a short ray meets in a large still mesh. Three asks every triangle of the mesh for each ray, which took
// several milliseconds for a modelled block and a tenth of all script time while driving. Here the triangles are sorted
// once into squares on the ground, and a ray asks only those of the squares it passes. The answer is the same.
const FRONT = 0, BACK = 1; // sides of a material, as three.js numbers them
const MOST = 64, WIDE = 64, STEP = 4096; // squares along a side, squares of one triangle, triangles between two pauses

// Squares of a geometry in its own coordinates, which may be metres or packed whole numbers, so the box is simply divided. A triangle over many squares goes to a list that every ray asks.
export function* cellsOf(geometry) {
  const { index, attributes: { position } } = geometry, count = (index ? index.count : position.count) / 3 | 0;
  const pv = version(position), iv = version(index);
  const at = index ? i => index.getX(i) : i => i, spans = new Uint8Array(count * 4);
  if (geometry.boundingBox === null) geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox, across = Math.min(MOST, Math.ceil(Math.sqrt(count / 4)) || 1), down = across;
  const start = new Int32Array(across * down + 1), wide = [];
  const wx = (max.x - min.x) / across || 1, wz = (max.z - min.z) / down || 1;
  const col = x => Math.min(across - 1, Math.max(0, Math.floor((x - min.x) / wx))), row = z => Math.min(down - 1, Math.max(0, Math.floor((z - min.z) / wz)));
  // Cell coordinates are 0..63, so four bytes per triangle suffice. Reserve 255 for a wide triangle.
  for (let t = 0; t < count; t++) {
    const a = at(t * 3), b = at(t * 3 + 1), c = at(t * 3 + 2), ax = position.getX(a), bx = position.getX(b), cx = position.getX(c), az = position.getZ(a), bz = position.getZ(b), cz = position.getZ(c);
    const x0 = col(Math.min(ax, bx, cx)), x1 = col(Math.max(ax, bx, cx)), z0 = row(Math.min(az, bz, cz)), z1 = row(Math.max(az, bz, cz));
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > WIDE) { wide.push(t); spans[t * 4] = 255; } else {
      spans[t * 4] = x0; spans[t * 4 + 1] = x1; spans[t * 4 + 2] = z0; spans[t * 4 + 3] = z1;
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) start[z * across + x + 1]++;
    }
    if (t % STEP === STEP - 1) yield;
  }
  for (let i = 1; i < start.length; i++) start[i] += start[i - 1];
  const Index = count <= 65536 ? Uint16Array : Uint32Array;
  const list = new Index(start[start.length - 1]), next = start.slice();
  for (let t = 0; t < count; t++) {
    if (spans[t * 4] !== 255) for (let z = spans[t * 4 + 2]; z <= spans[t * 4 + 3]; z++) for (let x = spans[t * 4]; x <= spans[t * 4 + 1]; x++) list[next[z * across + x]++] = t;
    if (t % STEP === STEP - 1) yield;
  }
  return { min, max, across, col, row, start, list, wide: new Index(wide), at, position, index, pv, iv };
}

const version = a => a?.isInterleavedBufferAttribute ? a.data.version : a?.version;

export function createRays(THREE) {
  const back = new THREE.Matrix4(), local = new THREE.Raycaster().ray, end = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), point = new THREE.Vector3(), best = new THREE.Vector3();
  // A new shop or a turn of the camera can trigger a second survey of
  // the same facade. Carry only the last survey's grids across jobs, never
  // the meshes. The grid uses local coordinates, so transforms can change.
  let previous = new WeakMap();
  const known = new Map();
  function endBatch(bytes = 0) {
    previous = new WeakMap();
    for (const [geometry, g] of known) {
      const cost = g.start.byteLength + g.list.byteLength + g.wide.byteLength;
      if (cost > bytes) continue;
      previous.set(geometry, g);
      bytes -= cost;
    }
    known.clear();
  }
  // Distance and place of the first hit of a THREE.Raycaster, or null.
  function* first(ray, mesh) {
    const { geometry, material } = mesh;
    if (Array.isArray(material) || mesh.isInstancedMesh || mesh.isBatchedMesh || mesh.isSkinnedMesh || geometry.morphAttributes.position || geometry.drawRange.start || geometry.drawRange.count !== Infinity) return ray.intersectObject(mesh, false)[0] || null;
    if (!mesh.layers.test(ray.layers)) return null;
    // Where the ray starts and ends, in the coordinates of the mesh.
    back.copy(mesh.matrixWorld).invert();
    local.origin.copy(ray.ray.origin).applyMatrix4(back);
    end.copy(ray.ray.direction).multiplyScalar(ray.far).add(ray.ray.origin).applyMatrix4(back);
    local.direction.subVectors(end, local.origin).normalize();
    // Many of the nearby walls miss even the short segment's extent.
    // Check that before allocating and binning the whole model.
    if (geometry.boundingBox === null) geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox, lx = Math.min(local.origin.x, end.x), hx = Math.max(local.origin.x, end.x), lz = Math.min(local.origin.z, end.z), hz = Math.max(local.origin.z, end.z);
    if (hx < min.x || lx > max.x || hz < min.z || lz > max.z) return null;
    let g = known.get(geometry);
    if (!g) {
      g = previous.get(geometry);
      if (!g || g.position !== geometry.attributes.position || g.index !== geometry.index ||
          g.pv !== version(g.position) || g.iv !== version(g.index)) {
        known.set(geometry, yield* cellsOf(geometry));
        // Scratch vectors and transforms can change while binning.
        return yield* first(ray, mesh);
      }
      known.set(geometry, g);
    }
    let far = ray.far, found = false;
    const ask = t => {
      a.fromBufferAttribute(g.position, g.at(t * 3)); b.fromBufferAttribute(g.position, g.at(t * 3 + 1)); c.fromBufferAttribute(g.position, g.at(t * 3 + 2));
      if (!(material.side === BACK ? local.intersectTriangle(c, b, a, true, point) : local.intersectTriangle(a, b, c, material.side === FRONT, point))) return;
      const d = point.applyMatrix4(mesh.matrixWorld).distanceTo(ray.ray.origin);
      if (d < ray.near || d > far || found && d === far) return;
      far = d; found = true; best.copy(point);
    };
    for (const t of g.wide) ask(t);
    for (let z = g.row(lz), z1 = g.row(hz); z <= z1; z++) for (let x = g.col(lx), x1 = g.col(hx); x <= x1; x++) for (let i = g.start[z * g.across + x], e = g.start[z * g.across + x + 1]; i < e; i++) ask(g.list[i]);
    return found ? { distance: far, point: best } : null;
  }
  return { first, endBatch };
}
