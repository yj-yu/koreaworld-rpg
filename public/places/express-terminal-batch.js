// One multi-draw of several shapes: the yards and every coach cost a single draw call together. The game leaves three's BatchedMesh out of
//   its bundle, so this fills the renderer's own path (isBatchedMesh, WEBGL_multi_draw) the way public/app-ext/campus-draw.js does.
//   batch(THREE, [geometry...], n, material) -> { mesh, set(i, matrix), shape(i, k), show(i, on), tint(i, color) }. Shapes: position, normal, color, uv, index.
//   A shape sorted by squares() counts as one shape per square. shade: { shape: the simpler shape that casts its shadow }.
/** Sorts the triangles into squares of so many metres, so that squares out of sight cost nothing, and in each square puts the triangles that
 *  look up last: the sun draws the sides turned away from it, so those never cast a shadow. userData.cells: [{ start, count, cast, ball }] */
export function squares(THREE, g, size) {
  const I = g.index.array, N = g.attributes.normal, P = g.attributes.position, by = new Map(), at = (i, k) => Math.floor((P.array[I[i] * 3 + k] + P.array[I[i + 1] * 3 + k] + P.array[I[i + 2] * 3 + k]) / 3 / size), v = new THREE.Vector3();
  for (let i = 0; i < I.length; i += 3) { const k = at(i, 0) + ',' + at(i, 2); if (!by.has(k)) by.set(k, [[], []]); by.get(k)[N.getY(I[i]) > .9 ? 1 : 0].push(I[i], I[i + 1], I[i + 2]); }
  let start = 0; g.userData.cells = [...by.values()].map(([a, b]) => { const all = [...a, ...b], box = new THREE.Box3(); for (const i of all) box.expandByPoint(v.fromBufferAttribute(P, i)); I.set(all, start); const c = { start, count: all.length, cast: a.length, ball: box.getBoundingSphere(new THREE.Sphere()) }; start += all.length; return c; });
  return g;
}
export function batch(THREE, shapes, n, material, night, shade = {}) {
  const g = new THREE.BufferGeometry(), parts = [], base = []; let vertices = 0, indices = 0, off = 0;
  for (const s of shapes) {
    s.computeBoundingSphere(); base.push(vertices); for (const c of s.userData.cells || [{ start: 0, count: s.index.count, cast: s.index.count, ball: s.boundingSphere.clone() }]) parts.push({ ...c, start: indices + c.start });
    vertices += s.attributes.position.count; indices += s.index.count;
  }
  for (const [k, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) { const a = new Float32Array(vertices * size); shapes.forEach((s, i) => a.set(s.attributes[k].array, base[i] * size)); g.setAttribute(k, new THREE.BufferAttribute(a, size)); }
  const index = vertices < 65536 ? new Uint16Array(indices) : new Uint32Array(indices); shapes.forEach((s, i) => { const a = s.index.array; for (let k = 0; k < a.length; k++) index[off + k] = a[k] + base[i]; off += a.length; }); g.setIndex(new THREE.BufferAttribute(index, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
  if (night) { const u = g.attributes.uv.array, w = new Float32Array(u.length); for (let i = 0; i < u.length; i += 2) w.set(night(u[i], u[i + 1]), i); g.setAttribute('uv1', new THREE.BufferAttribute(w, 2)); }
  const float = () => new THREE.DataTexture(new Float32Array(n * 16), 4, n, 1023, 1015), places = float(), order = new THREE.DataTexture(new Uint32Array(n), n, 1, 1029, 1014), tints = new THREE.DataTexture(new Float32Array(n * 4).fill(1), n, 1, 1023, 1015);
  const items = Array.from({ length: n }, () => ({ k: 0, on: false, ball: new THREE.Sphere(new THREE.Vector3(), 0) })), M = new THREE.Matrix4(), frustum = new THREE.Frustum(), c = new THREE.Color(); places.needsUpdate = order.needsUpdate = tints.needsUpdate = true;
  function list(camera, sun) {
    frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth); const ids = order.image.data; let k = 0, changed = false;
    for (let i = 0; i < n; i++) { const e = items[i]; if (!e.on || !frustum.intersectsSphere(e.ball)) continue; const p = parts[sun ? shade[e.k] ?? e.k : e.k]; if (ids[k] !== i) { ids[k] = i; changed = true; } mesh._multiDrawStarts[k] = p.start * index.BYTES_PER_ELEMENT; mesh._multiDrawCounts[k++] = sun ? p.cast : p.count; }
    mesh._multiDrawCount = k; if (changed) order.needsUpdate = true;
  }
  const mesh = Object.assign(new THREE.Mesh(g, material), { isBatchedMesh: true, frustumCulled: false, raycast() {}, _matricesTexture: places, _indirectTexture: order, _colorsTexture: tints,
    _multiDrawStarts: new Int32Array(n), _multiDrawCounts: new Int32Array(n), _multiDrawCount: 0, onBeforeRender: (r, s, camera) => list(camera), onBeforeShadow: (r, o, camera, light) => list(light, true) });
  g.addEventListener('dispose', () => { places.dispose(); order.dispose(); tints.dispose(); });
  const ball = i => { const e = items[i]; e.ball.copy(parts[e.k].ball).applyMatrix4(M.fromArray(places.image.data, i * 16)); };
  return { mesh, items, parts,
    set(i, m) { m.toArray(places.image.data, i * 16); places.needsUpdate = true; ball(i); }, shape(i, k) { items[i].k = k; ball(i); }, show(i, on) { items[i].on = on; }, tint(i, hex) { c.set(hex); tints.image.data.set([c.r, c.g, c.b, 1], i * 4); tints.needsUpdate = true; } };
}
