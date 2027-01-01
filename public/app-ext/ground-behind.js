// The far ground (terrain-overview-skirt in src/streamer.js) is one draw of short ranges, a row of cells each. On a street most of those
// cells lie behind the next block: 80,000 triangles a frame in Gangnam. Here the ranges are cut where the skyline of the buildings
// (src/horizon.js) hides a whole square of the ground. Only the picture on screen asks, and whatever is not proven hidden is drawn.
const PATCH = 16; // cells on a side of a square that is asked about as a whole

export function hideGround(THREE, mesh) {
  if (!mesh?.isBatchedMesh || mesh.userData.behind) return false; // without WEBGL_multi_draw it is a single range and cannot be cut
  mesh.userData.behind = true;
  const p = mesh.geometry.attributes.position, x0 = p.getX(0), z0 = p.getZ(0), cell = p.getX(1) - x0;
  let nx = 1; while (nx < p.count && p.getZ(nx) === z0) nx++;
  const nz = p.count / nx, row = (nx - 1) * 6, wide = Math.ceil((nx - 1) / PATCH), size = PATCH * cell;
  // the highest ground of every square, and in which frame it was last asked about
  const top = new Float32Array(wide * Math.ceil((nz - 1) / PATCH)).fill(-Infinity), hidden = new Uint8Array(top.length), asked = new Uint32Array(top.length);
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const t = Math.floor(j / PATCH) * wide + Math.floor(i / PATCH), k = j * nx + i;
    top[t] = Math.max(top[t], p.getY(k), p.getY(k + 1), p.getY(k + nx), p.getY(k + nx + 1));
  }
  const ROOM = nz * 4, starts = new Int32Array(nz), counts = new Int32Array(nz), before = mesh.onBeforeRender; let frame = 0;
  mesh._multiDrawStarts = new Int32Array(ROOM); mesh._multiDrawCounts = new Int32Array(ROOM);
  mesh._indirectTexture.dispose(); // one entry a range, all of them 0: every range is the same object
  mesh._indirectTexture = new THREE.DataTexture(new Uint32Array(ROOM), nz, 4, THREE.RedIntegerFormat || 1029, THREE.UnsignedIntType || 1014); mesh._indirectTexture.needsUpdate = true;
  mesh.onBeforeRender = function (renderer, scene, camera, ...rest) {
    before.call(this, renderer, scene, camera, ...rest);
    const sight = globalThis.__koopHorizon, S = mesh._multiDrawStarts, C = mesh._multiDrawCounts, rows = mesh._multiDrawCount;
    if (!sight || !camera.userData.main) return;
    for (let k = 0; k < rows; k++) { starts[k] = S[k] / 24; counts[k] = C[k] / 6; } // in cells
    frame++; let n = 0;
    for (let k = 0; k < rows; k++) {
      const j = Math.floor(starts[k] * 6 / row), first = starts[k] - j * (nx - 1), end = first + counts[k], q = Math.floor(j / PATCH), put = (a, b) => { if (b > a) { S[n] = (j * row + a * 6) * 4; C[n++] = (b - a) * 6; } };
      let from = first;
      if (n + wide + rows - k < ROOM) for (let i = first; i < end;) {
        const g = Math.floor(i / PATCH), t = q * wide + g, to = Math.min(end, (g + 1) * PATCH);
        if (asked[t] !== frame) { asked[t] = frame; const x = x0 + g * size, z = z0 + q * size; hidden[t] = sight.box(x, top[t] - 1, z, x + size, top[t], z + size) ? 1 : 0; }
        if (hidden[t]) { put(from, i); from = to; }
        i = to;
      }
      put(from, end);
    }
    mesh._multiDrawCount = n;
  };
  return true;
}
