// The road batch contains pavements, paint and whole neighbourhoods at
// grade. Only bridge sections have a fitted height at each axis sample.
// Reuse those samples without ever sending the full batch to the sun.
const { hypot, min, floor } = Math;

// A pair of edges, just below the asphalt. Road ribbons in chunk-worker
// use the same adjacent points and honour the normals at a fitted seam.
function edges(pts, ys, half) {
  const p = new Float32Array(pts.length * 6);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i - 1] || pts[i], b = pts[i + 1] || pts[i], q = pts[i];
    const dx = b[0] - a[0], dz = b[1] - a[1], len = hypot(dx, dz) || 1;
    const x = half * (q.n ? q.n[0] : -dz / len), z = half * (q.n ? q.n[1] : dx / len);
    const j = i * 6;
    p[j] = q[0] + x; p[j + 1] = p[j + 4] = ys[i] - .28; p[j + 2] = q[1] + z;
    p[j + 3] = q[0] - x; p[j + 5] = q[1] - z;
  }
  return p;
}

// Collapse a run only if *both* edges including the vertical curve
// stay within 6 cm. Limit the work at a sharp curve or a switchback.
function fits(p, a, b) {
  const x = p[b] - p[a], z = p[b + 2] - p[a + 2], len = x * x + z * z;
  if (len < .01) return false;
  let prev = 0;
  for (let i = a + 6; i < b; i += 6) {
    const t = ((p[i] - p[a]) * x + (p[i + 2] - p[a + 2]) * z) / len;
    if (t < prev || t > 1) return false;
    prev = t;
    for (let j = 0; j < 6; j += 3) {
      let d = 0;
      for (let k = j; k < j + 3; k++)
        d += (p[i + k] - p[a + k] - t * (p[b + k] - p[a + k])) ** 2;
      if (d > .0036) return false;
    }
  }
  return true;
}

// One pair of vertices per section. Share them across the two
// triangles and with the following span, never across separate roads.
export function deckFaces(roads) {
  const pos = [], idx = [];
  for (const { bridge, pts, ys, w } of roads) {
    if (!bridge || !ys || !(w > 0) || pts.length < 2 || ys.length !== pts.length) continue;
    const p = edges(pts, ys, w / 2);
    pos.push(p[0], p[1], p[2], p[3], p[4], p[5]);
    for (let a = 0, b; a < p.length - 6; a = b) {
      let n = min(12, (p.length - a) / 6 - 1);
      while (n > 1 && !fits(p, a, a + 6 * n)) n >>= 1;
      b = a + 6 * n;
      const k = pos.length / 3;
      pos.push(p[b], p[b + 1], p[b + 2], p[b + 3], p[b + 4], p[b + 5]);
      idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  }
  if (!idx.length) return null;
  const Index = pos.length / 3 < 65535 ? Uint16Array : Uint32Array;
  return { pos: new Float32Array(pos), idx: new Index(idx) };
}

export function createDeckShade(THREE, scene, sun) {
  let mesh, memo, live = [], next = [], lastX, lastZ, seen, last = -Infinity;
  function drop() {
    if (!mesh) return;
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh = null;
  }
  function layers() {
    // Traffic normally sets the sun's layers. A quiet street or
    // a phone with no cars can leave the light on its default.
    const mask = sun?.shadow.camera.layers;
    if (mask?.mask === 1) mask.enable(29);
  }
  function build(count) {
    const g = new THREE.BufferGeometry(), Index = count < 65535 ? Uint16Array : Uint32Array;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(new Index(count * 3), 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false });
    mesh = new THREE.Mesh(g, m);
    mesh.name = 'viaduct-shade';
    mesh.layers.set(29);
    mesh.layers.enable(28);
    mesh.userData.farShadow = mesh.castShadow = true;
    mesh.userData.still = { version: 0 };
    mesh.raycast = () => {};
    scene.add(mesh);
    layers();
  }
  return (stream, x, z, version, now) => {
    if (!stream?.roadsOfChunk) {
      if (!memo) return false;
      memo = undefined;
      live.length = 0;
      drop();
      return true;
    }
    if (mesh) layers();
    const sx = floor(x / 500), sz = floor(z / 500);
    // An eviction can leave the commit count unchanged. Angles,
    // frustum visibility and the order of tile arrival never enter.
    if (memo && lastX === sx && lastZ === sz && seen === version && now - last < 500) return false;
    last = now; lastX = sx; lastZ = sz; seen = version;
    memo ||= new WeakMap();
    let size = 0;
    for (let i = sx - 2; i <= sx + 2; i++) for (let j = sz - 2; j <= sz + 2; j++) {
      const rows = stream.roadsOfChunk(i, j, true);
      if (!rows?.length) continue;
      let p = memo.get(rows);
      if (p === undefined) memo.set(rows, p = deckFaces(rows));
      if (p) { next.push(p); size += p.pos.length / 3; }
    }
    if (next.length === live.length && next.every((p, i) => p === live[i])) { next.length = 0; return false; }
    const old = live; live = next; next = old; next.length = 0;
    if (!size) { drop(); return true; }
    // Reuse the buffers through a run of arriving tiles. Return excess
    // capacity after leaving a major interchange.
    const cap = mesh?.geometry.attributes.position.count;
    if (cap && (cap < size || cap > 2048 && cap > 8 * size)) drop();
    if (!mesh) build(2 ** Math.ceil(Math.log2(size)));
    const g = mesh.geometry, pos = g.attributes.position, idx = g.index;
    let at = 0, n = 0;
    for (const p of live) {
      pos.array.set(p.pos, at);
      const start = at / 3;
      for (let j = 0; j < p.idx.length; j++) idx.array[n++] = p.idx[j] + start;
      at += p.pos.length;
    }
    pos.clearUpdateRanges(); pos.addUpdateRange(0, at);
    idx.clearUpdateRanges(); idx.addUpdateRange(0, n);
    pos.needsUpdate = idx.needsUpdate = true;
    g.setDrawRange(0, n);
    mesh.userData.still.version++;
    // The unused tail can still hold vertices from a previous town.
    const box = g.boundingBox ||= new THREE.Box3();
    box.setFromArray(pos.array.subarray(0, at)).getBoundingSphere(g.boundingSphere ||= new THREE.Sphere());
    return true;
  };
}
