// One shadow draw for the nearby landmark models.
//
// The sun's shadow pass drew each landmark part by itself: on Gangnam-daero 53
// of 82 shadow draws were parts of the modelled blocks and towers. The depth
// pass never used those parts' own shaders, only their triangles, sides and
// visibility, so the same triangles in one mesh per side give the same map.
// Parts that need more than that (alpha test, alpha or displacement maps,
// skinning, instancing, morphs, their own depth material) and parts that move
// keep casting by themselves.
//
// Differences from drawing each part, both toward the real scene: a loaded
// model now casts while the camera looks away from it (its shadow can still
// fall into view), and the batch is culled as one run: parts lie in it from near
// to far, and each pass draws the runs of parts whose boxes meet the box of its map (one multi-draw; a device
// without that extension draws from the start to the last such part). A wide part,
// such as a whole quarter of hanok in one mesh, goes in as cells of CELL m, so
// only the cells near the sun's box are drawn. Walking MOVE m on sorts them again.
//
// The batch is visible only to the sun's cameras: layer 29 (set by
// src/traffic/shadow-hulls.js on the sun) and 28 (far-shadow.js), so no colour
// pass, reflection capture or picking draws it. It is built in 3 ms slices,
// swapped in one frame, and its CPU copy is freed after upload.
// globalThis.__koopLmShadow = 0 turns it off for an A/B.
const SUN = 29, FAR = 28, SLICE_MS = 3, MIN_VERTS = 256, CHECK = 30, WIDE = 150, CELL = 120, MOVE = 180, REST = 600;

// Large batches used to upload up to 11 MB in one bufferData during the
// shadow pass. Keep the previous casters live while uploading the replacement.
const SLICE_BYTES = 1024 * 1024;
export function* stage(gl, geo, attr, target) {
  const data = attr.array;
  if (data.byteLength <= SLICE_BYTES || gl.isContextLost()) return;
  const buffer = gl.createBuffer();
  if (!buffer) return;
  // Until WebGLAttributes takes ownership, an unseen batch may be cancelled,
  // culled, disposed or outlive its graphics context.
  let live = true;
  function release(taken) {
    if (!live) return;
    live = false;
    geo.removeEventListener('dispose', discard);
    gl.canvas.removeEventListener('webglcontextlost', discard);
    delete attr.takeStagedBuffer;
    if (!taken) gl.deleteBuffer(buffer);
  }
  function discard() { release(false); }
  geo.addEventListener('dispose', discard);
  gl.canvas.addEventListener('webglcontextlost', discard);
  const prev = gl.getParameter(target === gl.ARRAY_BUFFER ? gl.ARRAY_BUFFER_BINDING : gl.ELEMENT_ARRAY_BUFFER_BINDING);
  try {
    gl.bindBuffer(target, buffer);
    gl.bufferData(target, data.byteLength, attr.usage);
  } finally {
    gl.bindBuffer(target, prev);
  }
  // COPY_WRITE_BUFFER leaves the renderer's current vertex array alone.
  const write = gl.COPY_WRITE_BUFFER, step = SLICE_BYTES / data.BYTES_PER_ELEMENT;
  for (let at = 0; at < data.length; at += step) {
    if (!live || gl.isContextLost()) return discard();
    const before = gl.getParameter(gl.COPY_WRITE_BUFFER_BINDING);
    try {
      gl.bindBuffer(write, buffer);
      gl.bufferSubData(write, at * data.BYTES_PER_ELEMENT, data, at, Math.min(step, data.length - at));
    } finally {
      gl.bindBuffer(write, before);
    }
    yield;
  }
  if (live) attr.takeStagedBuffer = ctx => {
    if (ctx !== gl || gl.isContextLost()) return;
    release(true);
    return buffer;
  };
}

// Checking an unchanged batch every 30 frames only needs the lengths.
const hasData = a => globalThis.__koopRest?.hasData?.(a) ?? a.array.length > 0;

function usable(o) {
  const m = o.material;
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || o.morphTargetInfluences) return false;
  if (Array.isArray(m) || !m || o.customDepthMaterial || o.customDistanceMaterial || (o.userData.lmMove || 0) > 1) return false;
  if (m.alphaTest > 0 || m.alphaMap || m.displacementMap || m.clippingPlanes?.length || m.alphaToCoverage) return false;
  const g = o.geometry, p = g?.attributes?.position;
  return !!p && p.count >= MIN_VERTS && hasData(p) && (!g.index || hasData(g.index)) && g.drawRange.start === 0 && (g.drawRange.count === Infinity || !!o.userData.standardVerts);
}
// Points and indices of a part that cast: all, or the standard part when fine parts follow it (nearStrips in landmark-ground.js)
const points = o => o.userData.standardVerts || o.geometry.attributes.position.count;
const indices = o => !o.geometry.index ? points(o) : o.userData.standardVerts ? o.userData.standardCount : o.geometry.index.count;

// A village changes its index as the player walks (levels in landmark-ground.js): the shadow takes the whole standard part, which stays as it is.
const corners = o => o.userData.levels && o.userData.all || o.geometry.index.array;

export function createLmShadow({ THREE, scene, renderer }) {
  let root = null, parts = [], meshes = [], job = null, sig = '', frame = 0, sun = null, wide = false, builtAt = 0;
  const eyeAt = new THREE.Vector3(), now = new THREE.Vector3(), sunAt = to => sun ? sun.target.getWorldPosition(to) : to.set(0, 0, 0);
  const frustum = new THREE.Frustum(), clip = new THREE.Matrix4(), ball = new THREE.Sphere();
  const inv = new THREE.Matrix4(), m4 = new THREE.Matrix4(), v = new THREE.Vector3();
  const off = () => (globalThis.__koopLmShadow ?? 1) === 0;

  // Hidden parts (shader gate, cut-away floors) must not cast. The model's own
  // group is left out: it hides whenever the camera looks away.
  const shown = (o, top) => { for (let p = o; p && p !== top; p = p.parent) if (!p.visible) return false; return true; };

  function candidates() {
    const list = [];
    for (const g of root.children) {
      if (!g.name.startsWith('lm-near-') || !g.children.length) continue;
      g.traverse(o => { if (o !== g && (o.castShadow || o.userData.lmShadow) && usable(o) && shown(o, g)) list.push(o); });
    }
    return list;
  }

  function includeTriangle(box, pos, idx, i) {
    const { min, max } = box;
    for (let j = i; j < i + 3; j++) {
      const k = 3 * idx[j], x = pos[k], y = pos[k + 1], z = pos[k + 2];
      min.x = Math.min(min.x, x); min.y = Math.min(min.y, y); min.z = Math.min(min.z, z);
      max.x = Math.max(max.x, x); max.y = Math.max(max.y, y); max.z = Math.max(max.z, z);
    }
  }
  // Middle and half size
  const halves = ({ min: a, max: b }) => [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, (b.x - a.x) / 2, (b.y - a.y) / 2, (b.z - a.z) / 2];
  // Cells of a wide part: its triangles in the batch's index (from a to b), put in order by cell. Each has a ball around its points.
  function* cells(pos, idx, a, b, scratch) {
    // Stable counting sort. Remember one cell number per triangle, rather
    // than growing a JS array of three vertex indices in every cell.
    const by = new Map(), groups = [], owner = new Uint32Array((b - a) / 3);
    let t = performance.now(), lastX, lastZ, c;
    for (let i = a, n = 0; i < b; i += 3) {
      const v = 3 * idx[i], x = Math.floor(pos[v] / CELL), z = Math.floor(pos[v + 2] / CELL);
      if (x !== lastX || z !== lastZ) {
        const k = x + ',' + z;
        c = by.get(k);
        if (!c) {
          c = { id: groups.length, size: 0, box: new THREE.Box3() };
          by.set(k, c); groups.push(c);
        }
        lastX = x; lastZ = z;
      }
      owner[n++] = c.id; c.size += 3;
      includeTriangle(c.box, pos, idx, i);
      if (!(i - a & 4095) && performance.now() - t > SLICE_MS) { yield; t = performance.now(); }
    }
    const out = [];
    let at = a;
    for (const group of groups) {
      group.next = at;
      out.push({ from: at, to: at += group.size, box: halves(group.box), ball: group.box.getBoundingSphere(new THREE.Sphere()) });
    }
    // Reuse the final index buffer until all parts are sorted by reach.
    for (let i = a, n = 0; i < b; i += 3) {
      const group = groups[owner[n++]], j = group.next;
      scratch[j] = idx[i]; scratch[j + 1] = idx[i + 1]; scratch[j + 2] = idx[i + 2];
      group.next += 3;
      if (!(i - a & 4095) && performance.now() - t > SLICE_MS) { yield; t = performance.now(); }
    }
    idx.set(scratch.subarray(a, b), a);
    return out;
  }
  // Parts that meet the map's box, as runs of the index. The shader for multi-draws asks for a matrix by number: all of them read
  // the one identity matrix. Near and far of the map are left alone.
  const one = Object.assign(new THREE.DataTexture(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), 2, 2, 1023, 1015), { needsUpdate: true });
  let zeros = null;
  function several(mesh) {
    const n = mesh.userData.spans.length, s = Math.ceil(Math.sqrt(n));
    if (!(zeros?.image.width >= s)) { zeros?.dispose(); zeros = Object.assign(new THREE.DataTexture(new Uint32Array(s * s), s, s, 1029, 1014), { needsUpdate: true }); for (const m of meshes) if (m.isBatchedMesh) m._indirectTexture = zeros; }
    Object.assign(mesh, { isBatchedMesh: true, _matricesTexture: one, _indirectTexture: zeros, _colorsTexture: null, _multiDrawStarts: new Int32Array(n), _multiDrawCounts: new Int32Array(n), _multiDrawCount: 0 });
  }
  function runs(mesh, light) {
    const e = clip.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse).multiply(mesh.matrixWorld).elements, { spans } = mesh.userData;
    let n = 0, from = 0, on = false;
    for (const { end, box: b } of spans) {
      let meets = true;
      for (let r = 0; r < 2 && meets; r++) meets = Math.abs(e[r] * b[0] + e[r + 4] * b[1] + e[r + 8] * b[2] + e[r + 12]) <= 1.001 + Math.abs(e[r]) * b[3] + Math.abs(e[r + 4]) * b[4] + Math.abs(e[r + 8]) * b[5];
      if (meets && !on) mesh._multiDrawStarts[n++] = from * 4;
      if (meets) mesh._multiDrawCounts[n - 1] = end - mesh._multiDrawStarts[n - 1] / 4;
      on = meets; from = end;
    }
    mesh._multiDrawCount = n;
  }
  function range(mesh, light) {
    if (mesh.isBatchedMesh) return runs(mesh, light);
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse), light.coordinateSystem, light.reversedDepth);
    const { spans } = mesh.userData;
    let i = spans.length;
    while (i && !frustum.intersectsSphere(ball.copy(spans[i - 1].ball).applyMatrix4(mesh.matrixWorld))) i--;
    mesh.geometry.setDrawRange(0, i && spans[i - 1].end);
  }

  function* build(list) {
    // Keep the previous casters active until the positions and indices for
    // the replacement are readable. Normals and UVs are not used here.
    const rest = globalThis.__koopRest;
    if (rest) {
      const pending = [];
      for (const { geometry: g } of list) rest.whole({ attributes: { position: g.attributes.position }, index: g.index }, pending);
      if (pending.length) {
        let ready = false;
        Promise.all(pending).then(() => { ready = true; });
        while (!ready) yield;
      }
    }
    root.updateMatrixWorld();
    inv.copy(root.matrixWorld).invert();
    const eye = sunAt(new THREE.Vector3()).applyMatrix4(inv), reach = ({ ball: q }) => q.center.distanceTo(eye) - q.radius;
    wide = false;
    const bySide = new Map();
    for (const o of list) {
      const side = o.material.shadowSide ?? o.material.side;
      if (!bySide.has(side)) bySide.set(side, []);
      bySide.get(side).push(o);
    }
    let t = performance.now();
    const made = [];
    for (const [side, items] of bySide) {
      let nv = 0, ni = 0;
      for (const o of items) { nv += points(o); ni += indices(o); }
      const pos = new Float32Array(nv * 3), idx = new Uint32Array(ni), sorted = new Uint32Array(ni), mats = [], pieces = [];
      let vo = 0, io = 0;
      for (const o of items) {
        const g = o.geometry, p = g.attributes.position, n = points(o), ic = indices(o), from = io;
        m4.multiplyMatrices(inv, o.matrixWorld);
        mats.push([o, o.matrixWorld.clone()]);
        const lies = new THREE.Box3();
        for (let i = 0; i < n; i++) { lies.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m4)); pos[3 * (vo + i)] = v.x; pos[3 * (vo + i) + 1] = v.y; pos[3 * (vo + i) + 2] = v.z; if (!(i + 1 & 4095) && performance.now() - t > SLICE_MS) { yield; t = performance.now(); } }
        if (g.index) { const a = corners(o); for (let i = 0; i < ic; i++) idx[io + i] = a[i] + vo; io += ic; }
        else { for (let i = 0; i < n; i++) idx[io + i] = vo + i; io += n; }
        vo += n;
        if (!g.boundingSphere) g.computeBoundingSphere();
        const whole = { from, to: io, box: halves(lies), ball: g.boundingSphere.clone().applyMatrix4(m4) };
        if (whole.ball.radius > WIDE) { wide = true; pieces.push(...yield* cells(pos, idx, from, io, sorted)); t = performance.now(); } else pieces.push(whole);
        if (performance.now() - t > SLICE_MS) { yield; t = performance.now(); }
      }
      // Nearest edge first: each pass draws the batch from the start to the last piece it needs.
      const spans = [];
      let end = 0;
      for (const q of pieces.map(q => [reach(q), q]).sort((a, b) => a[0] - b[0])) { const { from, to, ball, box } = q[1]; sorted.set(idx.subarray(from, to), end); spans.push({ end: end += to - from, ball, box }); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setIndex(new THREE.BufferAttribute(sorted, 1));
      // Around the parts' own spheres: walking all the points again took 25 ms in one go, and range() tests each part anyway.
      const box = new THREE.Box3(), all = geo.boundingSphere = new THREE.Sphere();
      for (const { ball: b } of spans) { box.expandByPoint(v.copy(b.center).addScalar(b.radius)); box.expandByPoint(v.copy(b.center).addScalar(-b.radius)); }
      box.getCenter(all.center);
      for (const { ball: b } of spans) all.radius = Math.max(all.radius, all.center.distanceTo(b.center) + b.radius);
      // The shadow material depends only on the side. Keep its compiled
      // program when a change of geometry replaces the batch.
      const mat = meshes.find(m => m.material.side === side)?.material ??
        new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false });
      mat.shadowSide = side;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = 'lm-shadow-batch';
      mesh.castShadow = true;
      mesh.layers.set(SUN); mesh.layers.enable(FAR);
      mesh.raycast = () => {};
      mesh.userData.parts = mats;
      mesh.userData.spans = spans;
      if (renderer.isWebGLRenderer && renderer.extensions?.has('WEBGL_multi_draw')) several(mesh);
      mesh.onBeforeShadow = (r, o, camera, light) => range(mesh, light);
      made.push(mesh);
      yield; t = performance.now();
    }
    if (renderer.isWebGLRenderer) {
      const gl = renderer.getContext();
      let complete = false;
      try {
        for (const { geometry: g } of made) {
          yield* stage(gl, g, g.attributes.position, gl.ARRAY_BUFFER);
          yield* stage(gl, g, g.index, gl.ELEMENT_ARRAY_BUFFER);
        }
        complete = true;
      } finally {
        if (!complete) release(made, meshes);
      }
    }
    return made;
  }

  function release(old, keep) {
    for (const m of old) {
      m.removeFromParent();
      m.geometry.dispose();
      if (!keep.some(n => n.material === m.material)) m.material.dispose();
    }
  }

  function swap(made) {
    for (const [o] of parts) o.castShadow = true;
    release(meshes, made);
    meshes = made; parts = [];
    for (const m of made) {
      for (const p of m.userData.parts) { p[0].castShadow = false; p[0].userData.lmShadow = 1; parts.push(p); }
      root.add(m);
    }
  }

  return {
    get draws() { return meshes.length; },
    get parts() { return parts.length; },
    update() {
      if (!root?.parent) {
        if (root) { job?.return(); job = null; sig = ''; swap([]); }
        root = scene.getObjectByName('seoul-hero-landmarks');
        if (!root) return;
      }
      if (off() || !renderer.shadowMap.enabled) { if (job || meshes.length) { job?.return(); job = null; sig = ''; swap([]); } return; }
      // The sun's camera sees layer 29 once traffic starts; until then add it here.
      if (!sun?.parent) sun = scene.children.find(o => o.isDirectionalLight && o.castShadow && o.name !== 'far-shadow') || null;
      if (sun && sun.shadow.camera.layers.mask === 1) sun.shadow.camera.layers.enable(SUN);
      if (job) { const r = job.next(); if (r.done) { job = null; swap(r.value); } return; }
      if (++frame % CHECK) return;
      // A part that moved goes back to drawing itself after its second move.
      let moved = false;
      for (const [o, w] of parts) {
        const a = o.matrixWorld.elements, b = w.elements;
        if (Math.abs(a[12] - b[12]) + Math.abs(a[13] - b[13]) + Math.abs(a[14] - b[14]) + Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]) > 1e-4) { o.userData.lmMove = (o.userData.lmMove || 0) + 1; moved = true; }
      }
      const list = candidates();
      // Landmark props are set down on the ground after they load, which rewrites their points in place.
      const s = list.length + ':' + list.reduce((h, o) => (h * 31 + o.id + 1009 * (o.geometry.attributes.position.version || 0)) % 2147483647, 7);
      if (s !== sig || moved || wide && frame - builtAt > REST && sunAt(now).distanceTo(eyeAt) > MOVE) { sig = s; builtAt = frame; sunAt(eyeAt); job = build(list); }
    },
    dispose() { job?.return(); job = null; if (root) swap([]); one.dispose(); zeros?.dispose(); },
  };
}
