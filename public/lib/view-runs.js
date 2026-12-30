// Each row describes consecutive indices in the original order, so that
// overlapping markings keep their order. The worker's clusters use float
// bounds with uint offsets. The short bridge table uses exact floats for
// all eight fields. Both have min.xyz, first, max.xyz, count.
export function viewRuns(T, mesh, cuts, multi, axes) {
  const geometry = mesh.geometry, index = geometry.index;
  const boxes = new Float32Array(cuts.buffer, cuts.byteOffset, cuts.length);
  const frustum = new T.Frustum(), view = new T.Matrix4();
  const stride = index.array.BYTES_PER_ELEMENT;
  let starts, counts;
  if (multi) {
    // All parts share the mesh transform. Three's indexed multi-draw
    // path looks up one identity transform through a table of zeroes.
    const size = cuts.length / 8, side = Math.ceil(Math.sqrt(size));
    const matrix = new T.DataTexture(new Float32Array(view.elements), 4, 1, T.RGBAFormat, 1015); // FloatType
    const ids = new T.DataTexture(new Uint32Array(side * side), side, side, 1029, 1014); // RedIntegerFormat, UnsignedIntType
    matrix.needsUpdate = ids.needsUpdate = true;
    starts = new Int32Array(size);
    counts = new Int32Array(size);
    Object.assign(mesh, {
      isBatchedMesh: true, _matricesTexture: matrix, _indirectTexture: ids, _colorsTexture: null,
      _multiDrawStarts: starts, _multiDrawCounts: counts,
    });
  }
  // Picking and cameras with more than one view need the complete mesh.
  function whole() {
    if (!multi) return geometry.setDrawRange(0, Infinity);
    starts[0] = 0;
    counts[0] = index.count;
    mesh._multiDrawCount = 1;
  }
  function draw(renderer, cam) {
    if (cam.isArrayCamera) return whole();
    view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(mesh.matrixWorld);
    const planes = frustum.setFromProjectionMatrix(view, cam.coordinateSystem, cam.reversedDepth).planes;
    const gap = renderer?.extensions?.has?.('WEBGL_multi_draw') === false ? 4096 : 288;
    let n = 0, first = -1, last = 0;
    outer: for (let i = 0; i < cuts.length; i += 8) {
      for (let j = 0; j < 6; j++) {
        const p = planes[j], v = p.normal;
        const x = boxes[v.x < 0 ? i : i + 4], y = boxes[v.y < 0 ? i + 1 : i + 5], z = boxes[v.z < 0 ? i + 2 : i + 6];
        if (v.x * x + v.y * y + v.z * z + p.constant < -.05) continue outer;
      }
      if (axes) {
        // Long diagonal bridges leave large empty corners in the world
        // box. Project the planes onto the deck and its perpendicular.
        const k = i / 8 * 6, ux = axes[k], uz = axes[k + 1];
        for (let j = 0; j < 6; j++) {
          const p = planes[j], v = p.normal;
          const a = ux * v.x + uz * v.z, b = ux * v.z - uz * v.x;
          if (a * axes[k + (a > 0 ? 4 : 2)] + v.y * boxes[v.y < 0 ? i + 1 : i + 5] +
              b * axes[k + (b > 0 ? 5 : 3)] + p.constant < -.05) continue outer;
        }
      }
      const start = cuts[i + 3], end = start + cuts[i + 7];
      if (multi) {
        if (n && start - last <= gap) counts[n - 1] += end - last;
        else { starts[n] = start * stride; counts[n++] = end - start; }
      } else if (first < 0) first = start;
      last = end;
    }
    if (multi) mesh._multiDrawCount = n;
    else if (first < 0) geometry.setDrawRange(0, 0);
    else geometry.setDrawRange(first, last - first);
  }
  whole();
  const hooks = {
    onBeforeRender(r, s, cam) { draw(r, cam); },
    onBeforeShadow(r, o, cam, light) { draw(r, light); },
    onAfterRender: whole, onAfterShadow: whole,
  };
  const previous = {};
  for (const name in hooks) {
    previous[name] = mesh[name];
    mesh[name] = hooks[name];
  }
  // A renderer can retain the previous list of meshes after a visit.
  // Drop our arrays and callbacks without replacing another owner's hooks.
  geometry.addEventListener('dispose', function release() {
    geometry.removeEventListener('dispose', release);
    for (const name in hooks) if (mesh[name] === hooks[name]) mesh[name] = previous[name];
    if (!multi) return geometry.setDrawRange(0, Infinity);
    mesh._matricesTexture.dispose();
    mesh._indirectTexture.dispose();
    mesh._matricesTexture = mesh._indirectTexture = null;
    mesh._multiDrawStarts = mesh._multiDrawCounts = null;
    mesh._multiDrawCount = 0;
    mesh.isBatchedMesh = false;
  });
}
