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
// Where the device has multi-draws, the parts live in two buffers that stay (lm-shadow-rows.js): a landmark that arrives or
// leaves writes its own parts only. Other devices get the whole batch anew, as cards without that extension also need it sorted.
//
// The batch is visible only to the sun's cameras: layer 29 (set by
// src/traffic/shadow-hulls.js on the sun) and 28 (far-shadow.js), so no colour
// pass, reflection capture or picking draws it. It is built in 3 ms slices,
// swapped in one frame, and its CPU copy is freed after upload.
// globalThis.__koopLmShadow = 0 turns it off for an A/B.
import { createBake, createClock, indices, points } from './lm-shadow-bake.js';
import { createRow } from './lm-shadow-rows.js';

const SUN = 29, FAR = 28, MIN_VERTS = 256, CHECK = 30, MOVE = 180, REST = 600;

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

// How often the points of a part were written over. Points woven into one buffer with colours keep that number there.
const written = p => (p.isInterleavedBufferAttribute ? p.data : p).version || 0;

function usable(o) {
  const m = o.material;
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || o.morphTargetInfluences) return false;
  if (Array.isArray(m) || !m || o.customDepthMaterial || o.customDistanceMaterial || (o.userData.lmMove || 0) > 1) return false;
  if (m.alphaTest > 0 || m.alphaMap || m.displacementMap || m.clippingPlanes?.length || m.alphaToCoverage) return false;
  const g = o.geometry, p = g?.attributes?.position;
  return !!p && p.count >= MIN_VERTS && hasData(p) && (!g.index || hasData(g.index)) && g.drawRange.start === 0 && (g.drawRange.count === Infinity || !!o.userData.standardVerts);
}
export function createLmShadow({ THREE, scene, renderer }) {
  const bake = createBake(THREE);
  let root = null, parts = [], meshes = [], job = null, kept = null, rows = null, full = false, heard = null, sig = '', frame = 0, sun = null, wide = false, builtAt = 0;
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
    let n = 0, last = -1;
    for (const { from, end, box: b } of spans) {
      let meets = true;
      for (let r = 0; r < 2 && meets; r++) meets = Math.abs(e[r] * b[0] + e[r + 4] * b[1] + e[r + 8] * b[2] + e[r + 12]) <= 1.001 + Math.abs(e[r]) * b[3] + Math.abs(e[r + 4]) * b[4] + Math.abs(e[r + 8]) * b[5];
      if (!meets) continue;
      if (from !== last) mesh._multiDrawStarts[n++] = from * 4;
      mesh._multiDrawCounts[n - 1] = end - mesh._multiDrawStarts[n - 1] / 4;
      last = end;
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

  // Keep the previous casters active until the positions and indices for
  // the replacement are readable. Normals and UVs are not used here.
  function* readable(list) {
    const rest = globalThis.__koopRest;
    if (!rest) return;
    const pending = [];
    for (const { geometry: g } of list) rest.whole({ attributes: { position: g.attributes.position }, index: g.index }, pending);
    if (!pending.length) return;
    let ready = false;
    Promise.all(pending).then(() => { ready = true; });
    while (!ready) yield;
  }
  const sideOf = o => o.material.shadowSide ?? o.material.side;

  // The mesh that draws the pieces of one side
  function batch(geo, side, spans, mats) {
    // Around the parts' own spheres: walking all the points again took 25 ms in one go, and range() tests each part anyway.
    const box = new THREE.Box3(), all = geo.boundingSphere = new THREE.Sphere();
    for (const { ball: b } of spans) { box.expandByPoint(v.copy(b.center).addScalar(b.radius)); box.expandByPoint(v.copy(b.center).addScalar(-b.radius)); }
    box.getCenter(all.center);
    for (const { ball: b } of spans) all.radius = Math.max(all.radius, all.center.distanceTo(b.center) + b.radius);
    geo.boundingBox = box;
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
    if (multi()) several(mesh);
    mesh.onBeforeShadow = (r, o, camera, light) => range(mesh, light);
    return mesh;
  }
  const multi = () => !!(renderer.isWebGLRenderer && renderer.extensions?.has('WEBGL_multi_draw'));

  // Parts that stay in place on the card. `kept` maps a part to its entry: what it looked like when it was written, and where it lies.
  const keeps = () => !full && multi() && !!renderer.getContext().copyBufferSubData && globalThis.__koopLmRows !== 0;
  const form = o => o.userData.levels && o.userData.all || o.geometry.index;
  const same = (e, o) => {
    const at = o.geometry.attributes.position;
    if (!e || e.geometry !== o.geometry || e.position !== at || e.form !== form(o) || e.count !== indices(o) || e.points !== points(o) || e.side !== sideOf(o) || e.version !== written(at)) return false;
    if (e.form?.version !== e.formVersion) return false;
    const a = o.matrixWorld.elements, b = e.matrix.elements;
    for (let i = 0; i < 16; i++) if (a[i] !== b[i]) return false;
    return true;
  };
  function createRows() {
    const gl = renderer.getContext();
    return { gl, at: createRow(gl, gl.ARRAY_BUFFER, 3, gl.FLOAT), of: createRow(gl, gl.ELEMENT_ARRAY_BUFFER, 1, gl.UNSIGNED_INT) };
  }
  const leave = (e, r) => { r.at.give(e.at, e.points); r.of.give(e.of, e.count); };
  // After a long trip most of the row may lie empty. Then all of it is written anew into a row that fits.
  const roomy = () => rows && rows.of.bytes + rows.at.bytes > 4194304 && 3 * (rows.of.places.used * 4 + rows.at.places.used * 12) < rows.of.bytes + rows.at.bytes;

  function* change(list) {
    root.updateMatrixWorld();
    wide = false;
    const old = kept, had = rows, anew = !had || roomy(), use = anew ? createRows() : had, next = new Map(), fresh = [];
    let done = false;
    try {
      for (const o of list) { const e = !anew && old?.get(o); if (e && same(e, o)) next.set(o, e); else fresh.push(o); }
      yield* readable(fresh);
      root.updateMatrixWorld();
      const turn = inv.copy(root.matrixWorld).invert().clone(), clock = createClock();
      let sent = 0;
      for (const o of fresh) {
        const n = points(o), count = indices(o), pos = new Float32Array(3 * n), idx = new Uint32Array(count);
        const e = { geometry: o.geometry, form: form(o), formVersion: form(o)?.version, count, points: n, side: sideOf(o), position: o.geometry.attributes.position, version: written(o.geometry.attributes.position), matrix: o.matrixWorld.clone(), at: -1, of: -1, pieces: null };
        const { pieces } = yield* bake(o, m4.multiplyMatrices(turn, e.matrix).clone(), pos, idx, clock);
        e.at = use.at.take(n);
        e.of = e.at < 0 ? -1 : use.of.take(count);
        relink();
        // No room on the card: the batch is made the other way from now on.
        if (e.of < 0) { if (e.at >= 0) use.at.give(e.at, n); full = true; return null; }
        next.set(o, e);
        for (let i = 0; i < count; i++) idx[i] += e.at;
        e.pieces = pieces.map(p => ({ from: e.of + p.from, end: e.of + p.to, ball: p.ball, box: p.box }));
        for (const [row, at, data] of [[use.at, e.at, pos], [use.of, e.of, idx]]) for (const bytes of row.write(at, data)) if ((sent += bytes) >= 1048576) { sent = 0; yield; clock.start(); }
        if (clock.late()) { yield; clock.start(); }
      }
      const sides = new Map(), made = [];
      for (const [o, e] of next) {
        if (!sides.has(e.side)) sides.set(e.side, { spans: [], mats: [] });
        const s = sides.get(e.side);
        s.spans.push(...e.pieces); s.mats.push([o, e.matrix]);
      }
      for (const [side, { spans, mats }] of sides) {
        // Neighbours on the card that are both in view go out as one draw.
        spans.sort((a, b) => a.from - b.from);
        const geo = new THREE.BufferGeometry();
        link(geo, use);
        made.push(batch(geo, side, spans, mats));
      }
      done = true;
      return { made, commit() {
        kept = next; rows = use;
        if (anew) { had?.at.dispose(); had?.of.dispose(); } else for (const [o, e] of old) if (next.get(o) !== e) leave(e, use);
        if (!next.size) empty();
      } };
    } finally {
      // Given up on the way: what was written for it is free again, and what is drawn stays.
      if (!done) { if (anew) { use.at.dispose(); use.of.dispose(); } else if (rows === use) for (const [o, e] of next) if (old.get(o) !== e) leave(e, use); }
    }
  }
  const link = (geo, r) => { geo.setAttribute('position', r.at.attribute); geo.setIndex(r.of.attribute); };
  // A row that grew is another buffer on the card: the batches on screen take it at once.
  const relink = () => { if (rows) for (const m of meshes) if (m.geometry.index !== rows.of.attribute || m.geometry.attributes.position !== rows.at.attribute) link(m.geometry, rows); };
  // Everything goes: the graphics context was lost, or the landmarks left.
  function empty(gone = false) {
    kept = null;
    if (!rows) return;
    rows.at.dispose(gone); rows.of.dispose(gone); rows = null;
  }

  function* build(list) {
    yield* readable(list);
    root.updateMatrixWorld();
    inv.copy(root.matrixWorld).invert();
    const eye = sunAt(new THREE.Vector3()).applyMatrix4(inv), reach = ({ ball: q }) => q.center.distanceTo(eye) - q.radius;
    wide = false;
    const bySide = new Map();
    for (const o of list) {
      const side = sideOf(o);
      if (!bySide.has(side)) bySide.set(side, []);
      bySide.get(side).push(o);
    }
    const made = [], clock = createClock();
    for (const [side, items] of bySide) {
      let nv = 0, ni = 0;
      for (const o of items) { nv += points(o); ni += indices(o); }
      const pos = new Float32Array(nv * 3), idx = new Uint32Array(ni), sorted = new Uint32Array(ni), mats = [], pieces = [];
      let vo = 0, io = 0;
      for (const o of items) {
        const n = points(o), ic = indices(o), part = idx.subarray(io, io + ic);
        m4.multiplyMatrices(inv, o.matrixWorld);
        mats.push([o, o.matrixWorld.clone()]);
        const baked = yield* bake(o, m4.clone(), pos.subarray(3 * vo, 3 * (vo + n)), part, clock);
        for (let i = 0; i < ic; i++) part[i] += vo;
        for (const p of baked.pieces) pieces.push({ from: io + p.from, to: io + p.to, box: p.box, ball: p.ball });
        if (baked.wide) wide = true;
        vo += n; io += ic;
        if (clock.late()) { yield; clock.start(); }
      }
      // Nearest edge first: each pass draws the batch from the start to the last piece it needs.
      const spans = [];
      let end = 0;
      for (const q of pieces.map(q => [reach(q), q]).sort((a, b) => a[0] - b[0])) { const { from, to, ball, box } = q[1]; sorted.set(idx.subarray(from, to), end); spans.push({ from: end, end: end += to - from, ball, box }); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setIndex(new THREE.BufferAttribute(sorted, 1));
      made.push(batch(geo, side, spans, mats));
      yield; clock.start();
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
      // Rows that stay belong to all batches: three would delete them with the shape.
      if (m.geometry.index?.isGLBufferAttribute) { m.geometry.setIndex(null); m.geometry.deleteAttribute('position'); }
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

  function start(list) {
    if (!keeps()) return build(list);
    if (!heard) { heard = renderer.getContext(); heard.canvas.addEventListener('webglcontextlost', lost); }
    return change(list);
  }
  const stop = gone => { job?.return(); job = null; sig = ''; swap([]); empty(gone); };
  // The numbers on the card are gone and nothing here holds a copy: the parts cast by themselves until they are written again.
  const lost = () => { if (rows || job) stop(true); full = false; };
  function finish(r) {
    if (!r) sig = '';
    else if (r.commit) { swap(r.made); r.commit(); } else { swap(r); empty(); }
  }

  return {
    // Bytes on the card, and how many of them are in use
    get bytes() { return rows ? rows.at.bytes + rows.of.bytes : 0; },
    get used() { return rows ? 12 * rows.at.places.used + 4 * rows.of.places.used : 0; },
    get draws() { return meshes.length; },
    get parts() { return parts.length; },
    update() {
      if (!root?.parent) {
        if (root) stop();
        root = scene.getObjectByName('seoul-hero-landmarks');
        if (!root) return;
      }
      if (off() || !renderer.shadowMap.enabled) { if (job || meshes.length) stop(); return; }
      // The sun's camera sees layer 29 once traffic starts; until then add it here.
      if (!sun?.parent) sun = scene.children.find(o => o.isDirectionalLight && o.castShadow && o.name !== 'far-shadow') || null;
      if (sun && sun.shadow.camera.layers.mask === 1) sun.shadow.camera.layers.enable(SUN);
      if (job) { const r = job.next(); if (r.done) { job = null; finish(r.value); } return; }
      if (++frame % CHECK || heard?.isContextLost()) return;
      // A part that moved goes back to drawing itself after its second move.
      let moved = false;
      for (const [o, w] of parts) {
        const a = o.matrixWorld.elements, b = w.elements;
        if (Math.abs(a[12] - b[12]) + Math.abs(a[13] - b[13]) + Math.abs(a[14] - b[14]) + Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]) > 1e-4) { o.userData.lmMove = (o.userData.lmMove || 0) + 1; moved = true; }
      }
      const list = candidates();
      // Landmark props are set down on the ground after they load, which rewrites their points in place.
      const s = list.length + ':' + list.reduce((h, o) => (h * 31 + o.id + 1009 * written(o.geometry.attributes.position)) % 2147483647, 7);
      if (s !== sig || moved || wide && frame - builtAt > REST && sunAt(now).distanceTo(eyeAt) > MOVE) { sig = s; builtAt = frame; sunAt(eyeAt); job = start(list); }
    },
    dispose() { if (root) stop(); heard?.canvas.removeEventListener('webglcontextlost', lost); one.dispose(); zeros?.dispose(); },
  };
}
