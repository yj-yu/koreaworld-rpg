// Leaves out what the camera cannot see of meshes that hold a whole neighbourhood in one draw call: the shared street boxes
//   (box-pool.js), the real window parts (facade-relief.js) and the upper floor signs (floor-signs.js). Same picture, same draw calls.
//   How: the parts are grouped by 16 m cells of ground. Before each picture the cells are tested against the view, and the parts of
//   those that may show are copied, in their old order, into a second small buffer that this one draw reads instead of the whole one.
//   The copy takes in some more round the edge of the view, so it is made anew a few times in a turn, not in every frame. The test
//   itself is made in every frame before drawing, so nothing can come in late at the edge of the screen.
//   Everything else keeps the whole mesh: shadows, reflection captures, thumbnails and maps (any camera but the game's own, or the
//   game's own with other matrices than those tested), code that reads the mesh, and the WebGPU renderer, where nothing is touched.
//   thinShadow() below does the like for the sun's shadow of the street boxes, app-ext/prop-levels.js for props with levels of their own.
//   A/B: __koopViewCull.enabled = false for all of it, .more = false for the sun's shadow and the props only.
export const CELL = 16;
const EDGE = 5, TURN = .3, FEW = 256, MOST = .85, LOOK = 30;
const NONE = -2, WHOLE = -1; // instead of the number of parts in the copy
const live = globalThis.__koopViewCull ||= { enabled: true, more: true, packs: 0, ms: 0 };

// n parts to cells. boxOf(i, b) writes the bounds of part i: b = [x0, y0, z0, x1, y1, z1]. A part belongs to the cell of its middle,
// and a cell is as large as its parts, so long ones that reach into the next cell are never lost.
//   of: the cell of each part, mid: middle and half size of each cell, size: parts in each cell
export function toCells(n, boxOf, cell = CELL) {
  // A cell can hold every part. Keep full precision for the bounds.
  const Index = n <= 65535 ? Uint16Array : Uint32Array;
  const of = new Index(n), at = new Map(), box = [], size = [], b = [0, 0, 0, 0, 0, 0];
  let key = NaN, c = 0;
  for (let i = 0; i < n; i++) {
    boxOf(i, b);
    const k = Math.floor((b[0] + b[3]) / 2 / cell) * 4194304 + Math.floor((b[2] + b[5]) / 2 / cell);
    if (k !== key) {
      key = k; c = at.get(k);
      if (c === undefined) { at.set(k, c = size.length); size.push(0); box.push(Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity); }
    }
    of[i] = c; size[c]++;
    const o = c * 6;
    for (let q = 0; q < 3; q++) { if (b[q] < box[o + q]) box[o + q] = b[q]; if (b[q + 3] > box[o + q + 3]) box[o + q + 3] = b[q + 3]; }
  }
  const mid = new Float64Array(box.length); // middle and half size, which the test of every frame reads
  for (let o = 0; o < box.length; o += 6) for (let q = o; q < o + 3; q++) { mid[q] = (box[q] + box[q + 3]) / 2; mid[q + 3] = (box[q + 3] - box[q]) / 2; }
  return { n, of, mid, size: new Index(size) };
}

// The four side planes of a view in the mesh's own space, as normal and distance, 16 numbers. They meet in the eye, so what lies
// behind it is out too. Near and far are not asked: they differ between depth ranges and hardly ever cut one of these parts.
export function sidePlanes(projection, view, world, out) {
  const row = (r, c) => {
    let s = 0;
    for (let k = 0; k < 4; k++) { let t = 0; for (let j = 0; j < 4; j++) t += view[k + j * 4] * world[j + c * 4]; s += projection[r + k * 4] * t; }
    return s;
  };
  for (let c = 0; c < 4; c++) {
    const x = row(0, c), y = row(1, c), w = row(3, c);
    out[c] = w + x; out[4 + c] = w - x; out[8 + c] = w + y; out[12 + c] = w - y;
  }
  for (let p = 0; p < 16; p += 4) { const l = Math.hypot(out[p], out[p + 1], out[p + 2]) || 1; for (let c = 0; c < 4; c++) out[p + c] /= l; }
  return out;
}

// Cells that meet the view. edge: metres round it that count as well, turn: the same as a share of the distance from the eye.
export function inView({ mid, size }, P, out, edge = 0, turn = 0, ex = 0, ey = 0, ez = 0) {
  let parts = 0;
  const [a0, b0, c0, d0, a1, b1, c1, d1, a2, b2, c2, d2, a3, b3, c3, d3] = P, A = Math.abs;
  const e0 = A(a0), f0 = A(b0), g0 = A(c0), e1 = A(a1), f1 = A(b1), g1 = A(c1), e2 = A(a2), f2 = A(b2), g2 = A(c2), e3 = A(a3), f3 = A(b3), g3 = A(c3);
  for (let c = 0, o = 0; c < size.length; c++, o += 6) {
    const x = mid[o], y = mid[o + 1], z = mid[o + 2], hx = mid[o + 3], hy = mid[o + 4], hz = mid[o + 5];
    const far = turn ? -edge - turn * Math.sqrt((x - ex) ** 2 + (y - ey) ** 2 + (z - ez) ** 2) : -edge;
    const on = a0 * x + b0 * y + c0 * z + d0 + e0 * hx + f0 * hy + g0 * hz >= far && a1 * x + b1 * y + c1 * z + d1 + e1 * hx + f1 * hy + g1 * hz >= far &&
      a2 * x + b2 * y + c2 * z + d2 + e2 * hx + f2 * hy + g2 * hz >= far && a3 * x + b3 * y + c3 * z + d3 + e3 * hx + f3 * hy + g3 * hz >= far;
    out[c] = on ? 1 : 0;
    if (on) parts += size[c];
  }
  return parts;
}

// Copy the parts whose cell is on, in their old order (what lies on top of what stays the same). k numbers a part.
export function pick(src, dst, k, of, on, add = 0) {
  let n = 0;
  for (let i = 0; i < of.length;) {
    if (!on[of[i]]) { i++; continue; }
    let e = i + 1;
    while (e < of.length && on[of[e]]) e++;
    if ((e - i) * k > 64) dst.set(src.subarray(i * k, e * k), n * k);
    else for (let a = i * k, b = n * k; a < e * k;) dst[b++] = src[a++];
    n += e - i; i = e;
  }
  return n;
}

// Metres on one point of the shadow map that is being drawn, 0 for other renderers and lights.
export const texel = (renderer, camera) => {
  const map = live.enabled && renderer?.isWebGLRenderer && camera?.isOrthographicCamera && renderer.getRenderTarget?.();
  return map ? (camera.right - camera.left) / map.width : 0;
};
export const COARSE = .13; // the sun's usual map: 280 m on 2048 points

// The sun's shadow of an InstancedMesh of unit boxes: only those over the box of the sun's map, without those smaller than half a
// point of that map (7 cm), which hardly ever meet one. The copy takes in ROUND metres more, and is made before the
// frame is drawn. A map that has moved on further than that gets the whole mesh once, and the next frame a new copy.
const ROUND = 40;
export function thinShadow(scene, mesh) {
  const base = mesh.instanceMatrix, g = mesh.geometry, P = new Float64Array(16), Q = new Float64Array(16);
  let list = null, room = 0, n = 0, state = 0, size = 0, stale = false, kept = null; // state 0: no copy, 1: a copy round P
  const planes = (camera, to) => sidePlanes(camera.projectionMatrix.elements, camera.matrixWorldInverse.elements, mesh.matrixWorld.elements, to);
  const covers = () => { for (let p = 0; p < 16; p += 4) { if (Math.hypot(P[p] - Q[p], P[p + 1] - Q[p + 1], P[p + 2] - Q[p + 2]) > .002 || Q[p + 3] - P[p + 3] > ROUND - 1) return false; } return true; };
  const leave = join(scene, () => {
    if (!live.enabled || !live.more || !mesh.parent) { state = 0; return; }
    if (!stale) return;
    stale = false; P.set(Q); n = 0;
    const A = base.array;
    if (room < mesh.count) {
      room = Math.min(A.length / 16, Math.ceil(mesh.count * 1.25 / 256) * 256);
      list = new base.constructor(new Float32Array(room * 16), 16);
      list.usage = 35048; list.keepsArray = true; list.sent = -1; list.onUpload(() => { list.sent = list.version; });
      g.setAttribute('_sun', list);
    }
    const B = list.array;
    for (let i = 0, o = 0, end = mesh.count * 16; o < end; i++, o += 16) {
      const a = A[o], b = A[o + 1], c = A[o + 2], d = A[o + 4], e = A[o + 5], f = A[o + 6], u = A[o + 8], v = A[o + 9], w = A[o + 10];
      if (a * a + b * b + c * c < size && d * d + e * e + f * f < size && u * u + v * v + w * w < size) continue;
      const x = A[o + 12], y = A[o + 13], z = A[o + 14], hx = (Math.abs(a) + Math.abs(d) + Math.abs(u)) / 2, hy = (Math.abs(b) + Math.abs(e) + Math.abs(v)) / 2, hz = (Math.abs(c) + Math.abs(f) + Math.abs(w)) / 2;
      let p = 0;
      while (p < 16 && P[p] * x + P[p + 1] * y + P[p + 2] * z + P[p + 3] + Math.abs(P[p]) * hx + Math.abs(P[p + 1]) * hy + Math.abs(P[p + 2]) * hz >= -ROUND) p += 4;
      if (p < 16) continue;
      const to = n++ * 16;
      for (let k = 0; k < 16; k++) B[to + k] = A[o + k];
    }
    list.clearUpdateRanges(); list.addUpdateRange(0, n * 16); list.needsUpdate = true; state = 1;
  });
  const { onBeforeShadow, onAfterShadow } = mesh;
  mesh.onBeforeShadow = function (renderer, object, camera, light, ...rest) {
    onBeforeShadow.call(this, renderer, object, camera, light, ...rest);
    const t = kept ? 0 : texel(renderer, light);
    if (!t || t > .5) return; // maps seen from high up show no such boxes
    planes(light, Q);
    if (state !== 1 || size !== t * t / 4 || !covers()) { size = t * t / 4; stale = true; state = 0; return; }
    if (n && list.sent !== list.version) return;
    kept = [mesh.count]; mesh.instanceMatrix = list; mesh.count = n;
  };
  mesh.onAfterShadow = function (...a) {
    if (kept) { mesh.instanceMatrix = base; mesh.count = kept[0]; kept = null; }
    onAfterShadow.apply(this, a);
  };
  return { changed() { stale = size > 0; state = 0; }, dispose: leave, get drawn() { return state ? n : -1; } };
}

const hooks = new WeakMap();
function join(scene, one) {
  let h = hooks.get(scene);
  if (!h) {
    const all = new Set(), before = scene.onBeforeRender;
    const run = function (renderer, world, camera, ...rest) {
      before?.call(this, renderer, world, camera, ...rest);
      if (!renderer?.isWebGLRenderer || camera !== globalThis.__game?.camera) return;
      const t0 = performance.now();
      for (const c of all) c(camera);
      live.ms = performance.now() - t0;
    };
    scene.onBeforeRender = run;
    hooks.set(scene, h = { all, done() { if (scene.onBeforeRender === run) { scene.onBeforeRender = before; hooks.delete(scene); } } });
  }
  h.all.add(one);
  return () => { h.all.delete(one); if (!h.all.size) h.done(); };
}

// mesh: an InstancedMesh, a mesh of instanced geometry or a plain triangle mesh. It must not turn or scale, only move.
//   count(): its parts now, boxOf: see toCells (in the mesh's own space), plain: parts are triangles. For non-indexed triangles pass makeIndex(vertexCount).
// Call changed() whenever static parts change. For moving, supply a
// fixed-capacity rigid InstancedMesh with its geometry sphere computed.
export function cullToView(scene, mesh, { count, boxOf, plain, makeIndex, few = FEW, recheck = LOOK, moving = false }) {
  const g = mesh.geometry, P = new Float64Array(16), seen = new Float64Array(25), now = new Float64Array(25);
  // where the renderer finds the numbers of an instance
  const slots = plain ? [[g, 'index']] : mesh.isInstancedMesh ? [[mesh, 'instanceMatrix'], [mesh, 'instanceColor']].filter(([o, key]) => o[key]) : Object.keys(g.attributes).filter(k => g.attributes[k].isInstancedBufferAttribute).map(k => [g.attributes, k]);
  if (g.isInstancedBufferGeometry) g._maxInstanceCount = Infinity; // three would take the length of the first buffer it meets, which may be the copy
  let cells = null, on, had, packs = null, room = 0, packed = NONE, ready = false, age = 0, kept = null;
  const sign = (camera, to) => { to.set(camera.matrixWorldInverse.elements); const e = camera.projectionMatrix.elements; to[16] = e[0]; to[17] = e[5]; to[18] = e[8]; to[19] = e[9]; to[20] = e[15]; to.set(mesh.matrixWorld.elements.slice(12, 15), 21); return to; };
  function grow(n) {
    room = moving ? mesh.instanceMatrix.count : Math.ceil(n * 1.25 / 256) * 256;
    packs = slots.map(([from, name], i) => {
      const a = from[name], k = plain ? 3 : a.itemSize;
      const b = makeIndex ? makeIndex(room * 3) : new a.constructor(new a.array.constructor(room * k), plain ? 1 : k);
      b.usage = 35048; b.keepsArray = true; b.sent = -1;
      // An instance buffer goes to the card with its geometry, under a name no shader asks for. Three sends an index by itself.
      if (!plain) { b.onUpload(() => { b.sent = b.version; }); g.setAttribute('_cull' + i, b); }
      return b;
    });
  }
  function pack(camera) {
    const e = camera.matrixWorld.elements, m = mesh.matrixWorld.elements;
    const n = inView(cells, P, on, EDGE, TURN, e[12] - m[12], e[13] - m[13], e[14] - m[14]);
    [on, had] = [had, on]; age = 0;
    if (n > cells.n * MOST) return packed = WHOLE; // nearly all of it: the whole mesh does
    // A fixed view at a campus boundary can repeatedly ask to trim the
    // same margin. Reuse the copy only when every selected cell matches.
    if (plain && n === packed) {
      let i = 0;
      while (i < on.length && on[i] === had[i]) i++;
      if (i === on.length) return;
    }
    copy(n);
  }
  function copy(n) {
    if (n > room) grow(n);
    if (n) slots.forEach(([from, name], i) => {
      const b = packs[i], k = plain ? 3 : b.itemSize;
      if (makeIndex) {
        // Non-indexed geometry: generate the visible indices in source order
        // without retaining a second index for the whole campus.
        const dst = b.array, of = cells.of;
        for (let j = 0, w = 0; j < of.length; j++) if (had[of[j]]) {
          dst[w++] = 3 * j; dst[w++] = 3 * j + 1; dst[w++] = 3 * j + 2;
        }
      } else pick(from[name].array, b.array, k, cells.of, had);
      b.clearUpdateRanges(); b.addUpdateRange(0, n * k); b.needsUpdate = true;
    });
    live.packs++;
    return packed = n;
  }
  // Small fleets move every frame. One conservative sphere per rigid
  // instance, without allocating a new spatial index or changing the
  // source order. The radius includes the offset of the model centre.
  function fleet(camera) {
    const n = mesh.count;
    if (!n) return;
    if (!cells) {
      const cap = mesh.instanceMatrix.count;
      cells = { of: Uint32Array.from({ length: cap }, (_, i) => i) };
      had = new Uint8Array(cap);
    }
    sidePlanes(camera.projectionMatrix.elements, camera.matrixWorldInverse.elements, mesh.matrixWorld.elements, P);
    const A = mesh.instanceMatrix.array, sphere = g.boundingSphere, r = sphere.radius + sphere.center.length() + .1;
    let seenCount = 0;
    had.fill(0);
    next: for (let i = 0; i < n; i++) {
      const o = i * 16, x = A[o + 12], y = A[o + 13], z = A[o + 14];
      for (let j = 0; j < 16; j += 4) if (P[j] * x + P[j + 1] * y + P[j + 2] * z + P[j + 3] < -r) continue next;
      had[i] = 1;
      seenCount++;
    }
    if (seenCount > n * MOST) return;
    copy(seenCount);
    sign(camera, seen); ready = true;
  }
  // The previous packed copy already covers the tight frustum. Retain the
  // tight count too so a stationary camera still trims an oversized copy.
  const previous = new Float64Array(16);
  let tight;
  function look(camera) {
    ready = false;
    if (!live.enabled || !mesh.visible || !mesh.parent) return;
    if (moving) return fleet(camera);
    if (!cells) {
      const n = count();
      if (n < few) return;
      cells = toCells(n, boxOf); on = new Uint8Array(cells.size.length); had = new Uint8Array(cells.size.length); packed = NONE;
    }
    sidePlanes(camera.projectionMatrix.elements, camera.matrixWorldInverse.elements, mesh.matrixWorld.elements, P);
    let miss = packed === NONE;
    let i = 0;
    if (!miss) while (i < 16 && P[i] === previous[i]) i++;
    if (i !== 16) {
      previous.set(P);
      tight = inView(cells, P, on, .05);
      if (packed >= 0) for (let c = 0; c < on.length; c++) if (on[c] > had[c]) { miss = true; break; }
    }
    const n = tight;
    // The whole mesh drawn, or a copy that has grown too large for the view (after a turn, or zoomed in): look again now and then.
    if (age >= recheck && (packed === WHOLE ? n < cells.n * .6 : n < packed * .5)) { age = 0; miss = true; }
    age++;
    if (miss) pack(camera);
    if (packed >= 0) { sign(camera, seen); ready = true; }
  }
  const { onBeforeRender, onAfterRender } = mesh;
  mesh.onBeforeRender = function (renderer, world, camera, ...rest) {
    onBeforeRender.call(this, renderer, world, camera, ...rest);
    if (!ready || kept || !renderer.isWebGLRenderer || packed && !plain && packs.some(b => b.sent !== b.version)) return;
    sign(camera, now);
    for (let i = 0; i < 24; i++) if (now[i] !== seen[i]) return;
    kept = slots.map(([from, name]) => from[name]);
    if (packs) slots.forEach(([from, name], i) => { from[name] = packs[i]; });
    if (plain) { kept.n = g.drawRange.count; g.drawRange.count = packed * 3; } else if (mesh.isInstancedMesh) { kept.n = mesh.count; mesh.count = packed; } else { kept.n = g.instanceCount; g.instanceCount = packed; }
  };
  mesh.onAfterRender = function (...a) {
    if (kept) {
      slots.forEach(([from, name], i) => { from[name] = kept[i]; });
      if (plain) g.drawRange.count = kept.n; else if (mesh.isInstancedMesh) mesh.count = kept.n; else g.instanceCount = kept.n;
      kept = null;
    }
    onAfterRender.apply(this, a);
  };
  const leave = join(scene, look);
  // A street can be repacked at every tile edge. None of these CPU tables
  // are mesh attributes. Keep a table intact if a caller holds a snapshot.
  let shared = false;
  function changed() {
    if (cells && !shared) {
      cells.of.buffer.transfer?.(0);
      cells.mid?.buffer.transfer?.(0);
      cells.size?.buffer.transfer?.(0);
    }
    on?.buffer.transfer?.(0);
    had?.buffer.transfer?.(0);
    cells = on = had = null;
    shared = ready = false;
  }
  return { changed, dispose() { leave(); changed(); }, get cells() { shared = !!cells; return cells; }, get packed() { return ready ? packed : 0; } };
}

// Unit boxes with a separate instance colour and any rotation or scale.
export function cullBoxes(scene, mesh) {
  // half the size of a turned box along the axes of the world: half of the sum of its edges there
  return cullToView(scene, mesh, { count: () => mesh.count, boxOf(i, b) {
    const A = mesh.instanceMatrix.array, o = i * 16;
    for (let q = 0; q < 3; q++) { const h = (Math.abs(A[o + q]) + Math.abs(A[o + 4 + q]) + Math.abs(A[o + 8 + q])) / 2; b[q] = A[o + 12 + q] - h; b[q + 3] = A[o + 12 + q] + h; }
  } });
}
