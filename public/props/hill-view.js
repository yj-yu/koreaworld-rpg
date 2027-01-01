// Draws only the instances that the player's camera sees (forest floor of hill-cover.js).
// The full lists stay in plain arrays. The buffer of each mesh holds the instances in view, in their own order, so the picture stays the same.
// What a turn of a few degrees or a short step could bring into view is in the buffer too, so a walking or turning player fills it only now and then.
// Any other camera (a mirror, a picture for the phone) gets the full lists. Nothing runs while the camera rests.
// `ends` names meshes whose shader folds an instance away beyond a distance in metres: those are left out as well.
// Only for meshes without a shadow: a shadow would need the instances behind the camera too.
const STEP = 1.5, TURN = .12; // metres and radians (7 degrees) the camera moves before the buffers are filled again
// The WebGPU renderer shifts the picture by another part of a pixel in every frame (src/webgpu/light/temporal.js). This is the projection
// without that shift, rounded so that a camera at rest gives the same numbers each time. Read it before the next call.
const calm = new Float64Array(16);
export function steady(camera) {
  const p = camera.projectionMatrix.elements, v = camera.view;
  if (!v?.enabled || v.width !== v.fullWidth || v.height !== v.fullHeight) return p;
  for (let i = 0; i < 16; i++) calm[i] = p[i];
  calm[8] -= 2 * v.offsetX / v.fullWidth; calm[9] += 2 * v.offsetY / v.fullHeight;
  for (const i of [0, 5, 8, 9]) calm[i] = Math.round(calm[i] * 1e9) / 1e9;
  return calm;
}
export function onlyInView(scene, meshes, ends = {}, game = () => globalThis.__game) {
  const V = new Float64Array(20), seenBy = new Float64Array(32), slack = 2 * Math.sin(TURN / 2), room = STEP * (1 + slack);
  const lists = meshes.map(mesh => {
    const ball = mesh.geometry.boundingSphere || (mesh.geometry.computeBoundingSphere(), mesh.geometry.boundingSphere);
    // The sphere of the full list, as InstancedMesh would compute it: three.js sorts the batches by its centre.
    mesh.boundingSphere = ball.clone(); mesh.boundingSphere.makeEmpty();
    mesh.computeBoundingSphere = () => {};
    return { mesh, ball, one: ball.clone(), end: ends[mesh.name] + STEP || Infinity, n: 0, at: new Float32Array(1024), tint: new Float32Array(192), balls: new Float32Array(256), rows: new Uint32Array(64), shown: 0 };
  });
  let fresh = true, whole = false, dead = false;

  function begin() { for (const l of lists) l.n = 0; }
  // `reach` is the radius of an instance whose matrix shears, which its longest axis does not bound.
  function push(k, matrix, colour, reach) {
    const l = lists[k], i = l.n++, e = matrix.elements;
    if (i * 16 === l.at.length) for (const key of ['at', 'tint', 'balls', 'rows']) { const old = l[key]; l[key] = new old.constructor(old.length * 2); l[key].set(old); }
    l.at.set(e, i * 16);
    if (colour) { l.tint[i * 3] = colour.r; l.tint[i * 3 + 1] = colour.g; l.tint[i * 3 + 2] = colour.b; } else l.tint.fill(1, i * 3, i * 3 + 3);
    l.one.copy(l.ball).applyMatrix4(matrix);
    if (i) l.mesh.boundingSphere.union(l.one); else l.mesh.boundingSphere.copy(l.one);
    l.balls[i * 4] = l.one.center.x; l.balls[i * 4 + 1] = l.one.center.y; l.balls[i * 4 + 2] = l.one.center.z; l.balls[i * 4 + 3] = -(reach || l.one.radius) - .05;
  }
  function end() {
    fresh = true;
    // Empty until the next picture asks for its instances.
    for (const { mesh } of lists) { mesh.count = 0; mesh.visible = !mesh.frustumCulled; }
  }

  // The first n rows go to the buffer. Without a change of rows there is nothing to upload.
  function show(l, n, changed) {
    const { mesh, at, tint, rows } = l;
    if (changed && n) {
      const m = mesh.instanceMatrix, c = mesh.instanceColor, a = m.array, b = c.array;
      for (let i = 0, p = 0, q = 0; i < n; i++) {
        let s = rows[i] * 16, t = rows[i] * 3;
        for (let k = 0; k < 16; k++) a[p++] = at[s++];
        b[q++] = tint[t++]; b[q++] = tint[t++]; b[q++] = tint[t];
      }
      for (const [buffer, size] of [[m, 16], [c, 3]]) { buffer.clearUpdateRanges(); buffer.addUpdateRange(0, n * size); buffer.needsUpdate = true; }
    }
    l.shown = n;
  }
  function all() {
    for (const l of lists) { for (let i = 0; i < l.n; i++) l.rows[i] = i; show(l, l.n, true); }
  }
  function cull(ex, ey, ez) {
    const [x0, y0, z0, w0, x1, y1, z1, w1, x2, y2, z2, w2, x3, y3, z3, w3, x4, y4, z4, w4] = V;
    for (const l of lists) {
      const { balls, rows, end } = l;
      let n = 0, changed = fresh;
      for (let i = 0, k = 0; i < l.n; i++, k += 4) {
        const x = balls[k], y = balls[k + 1], z = balls[k + 2], a = x - ex, b = y - ey, c = z - ez, d = Math.sqrt(a * a + b * b + c * c), r = balls[k + 3] - room - slack * d;
        if (d + balls[k + 3] > end) continue;
        if (x4 * x + y4 * y + z4 * z + w4 < r || x0 * x + y0 * y + z0 * z + w0 < r || x1 * x + y1 * y + z1 * z + w1 < r || x2 * x + y2 * y + z2 * z + w2 < r || x3 * x + y3 * y + z3 * z + w3 < r) continue;
        if (rows[n] !== i) { rows[n] = i; changed = true; }
        n++;
      }
      show(l, n, changed || n > l.shown);
    }
  }
  // Has the camera left the slack? The angle between two poses is the largest that any direction turned by.
  function moved(p, m) {
    let trace = 0;
    for (let i = 0; i < 16; i++) if (seenBy[i] !== p[i]) return true;
    for (let i = 0; i < 11; i++) trace += m[i] * seenBy[i + 16];
    return trace < 1 + 2 * Math.cos(TURN) || Math.hypot(m[12] - seenBy[28], m[13] - seenBy[29], m[14] - seenBy[30]) > STEP;
  }
  function look(camera) {
    if (api.everything || camera !== game()?.camera) {
      if (!whole || fresh) all();
      whole = true; fresh = false;
      return;
    }
    const p = steady(camera), w = camera.matrixWorldInverse.elements, m = camera.matrixWorld.elements;
    fresh ||= whole;
    if (!fresh && !moved(p, m)) return;
    seenBy.set(p); seenBy.set(m, 16);
    // The four side planes and the one the camera looks out of: w + x, w - x, w + y, w - y, w, unit length.
    for (let k = 0; k < 5; k++) {
      const sign = k > 3 ? 0 : k & 1 ? -1 : 1, c = k >> 1 & 1, q = k * 4;
      for (let j = 0; j < 4; j++) { V[q + j] = 0; for (let i = 0; i < 4; i++) V[q + j] += (p[i * 4 + 3] + sign * p[i * 4 + c]) * w[j * 4 + i]; }
      const d = Math.hypot(V[q], V[q + 1], V[q + 2]) || 1; for (let j = 0; j < 4; j++) V[q + j] /= d;
    }
    cull(m[12], m[13], m[14]);
    fresh = whole = false;
  }
  const before = scene.onBeforeRender;
  function prepare(renderer, target, camera, ...rest) {
    before?.call(this, renderer, target, camera, ...rest);
    if (dead) return;
    look(camera);
    // A mesh that was never drawn stays visible, so that its shader compiles before it is needed (warm in src/street-props.js).
    for (const { mesh, shown } of lists) { mesh.count = shown; mesh.visible = shown > 0 || !mesh.frustumCulled; }
  }
  scene.onBeforeRender = prepare;
  const api = {
    begin, push, end,
    everything: false, // for tests: draw the full lists
    counts: () => lists.map(l => [l.shown, l.n]),
    dispose() { dead = true; if (scene.onBeforeRender === prepare) scene.onBeforeRender = before; },
  };
  return api;
}
