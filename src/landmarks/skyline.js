import * as THREE from '../three-ns.js';
import { runAll, work } from '../frame-work.js';
import { tex } from '../shell-pool.js';
import { giveUp, spent } from '../spent.js';
import { boundsOf } from '../../public/lib/corner-rows.js';

// The shader and the roof lights address a building by its permanent catalog
// index. Only the vertex ranges move when the player changes neighbourhoods.
const columns = ['position', 'normal', 'uv', 'color'];
const pad = 5000, cruise = 36000, lead = 2000;
const within = (p, x, z, r) => p && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r;
export function retireSkyline(g) {
  // The desktop source renderer uses plain attributes without the rest hook.
  for (const a of [...Object.values(g.attributes), g.index]) if (a && !('_a' in a)) spent(a.array);
  globalThis.__koopRest?.discard?.(g);
  g.dispose();
}

export function* skylineBatch(fars, material, focus, builder) {
  let current, next;
  function* pack(page) {
    // Start small, also after a jump. On the move allow a quarter more
    // silhouettes so a flight across a city can keep the same buffers.
    // The first omitted building bounds how far we can go in ANY direction.
    page.pad = pad;
    if (current && within(current, page.x, page.z, current.pad)) {
      const gaps = new Float64Array(fars.length);
      let close = 0;
      for (let i = 0; i < fars.length; i++) {
        const e = fars[i];
        gaps[i] = Math.hypot(e.x - page.x, e.z - page.z) - e.farRadius;
        if (gaps[i] < pad) close++;
      }
      page.pad = Math.min(cruise, gaps.sort()[Math.floor(close * 1.25)] ?? cruise);
      spent(gaps);
    }
    const rows = [];
    for (let i = 0; i < fars.length; i++) {
      const e = fars[i];
      if (!focus || within(e, page.x, page.z, e.farRadius + page.pad)) rows.push({ i, far: e.farMesh });
    }
    // A long trip through empty country can leave the membership unchanged.
    if (current && rows.length === current.rows.length && rows.every((r, j) => r.i === current.rows[j].i)) {
      page.rows = current.rows;
      page.geometry = current.geometry;
      return;
    }

    let vertices = 0;
    const parts = [], build = focus && rows.length && builder();
    const geometry = new THREE.BufferGeometry();
    try {
      for (const row of rows) {
        yield;
        const part = focus ? build(fars[row.i].id) : columns.map(k => row.far.geometry.attributes[k].array);
        // An older catalog can list a landmark without its silhouette.
        if (!part) continue;
        rows[parts.length] = row;
        parts.push(part);
        row.start = vertices;
        row.count = part[0].length / 3;
        vertices += row.count;
      }
      rows.length = parts.length;
      if (vertices) for (const [i, key] of columns.entries()) {
        yield;
        const size = key === 'uv' ? 2 : 3, array = new Float32Array(vertices * size);
        for (let j = 0; j < parts.length; j++) {
          const src = parts[j][i];
          array.set(src, rows[j].start * size);
          if (focus) spent(src);
        }
        geometry.setAttribute(key, new THREE.BufferAttribute(array, size));
      }
      // Three also sorts uncullable meshes by their sphere. Reading the
      // positions after upload gives up their private ownership. Compute
      // the same sphere in slices while the page is still being prepared.
      if (focus && vertices) {
        const box = yield* boundsOf(geometry.attributes.position.array, vertices, 3);
        geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(...box.center), box.radius);
      }
      page.rows = rows;
      page.geometry = giveUp(geometry);
    } finally {
      // A second destination can interrupt the build at any yield, even
      // halfway through copying attributes. No card owns these arrays yet.
      if (!page.geometry && focus) {
        for (const part of parts) for (const a of part) spent(a);
        retireSkyline(geometry);
      }
    }
  }

  const initial = { x: focus?.x, z: focus?.z };
  yield* pack(initial);
  current = initial;
  const n = fars.length, matrices = tex(n, 4), indirect = tex(n, 1, 1);
  const data = matrices.image.data, ids = indirect.image.data, m = new THREE.Matrix4();
  fars.forEach((e, i) => m.makeTranslation(e.farMesh.position).toArray(data, i * 16));
  const mesh = new THREE.Mesh(current.geometry, material);
  Object.assign(mesh, {
    name: 'lm-far-batch', isBatchedMesh: true, frustumCulled: false, raycast() {},
    visible: !!current.rows.length,
    _matricesTexture: matrices, _indirectTexture: indirect, _colorsTexture: null,
    _multiDrawStarts: new Int32Array(n), _multiDrawCounts: new Int32Array(n), _multiDrawCount: 0,
    onBeforeRender() {
      let k = 0;
      for (const row of current.rows) {
        const i = row.i, f = row.far, y = Math.fround(f.position.y), o = i * 16 + 13;
        if (data[o] !== y) { data[o] = y; matrices.needsUpdate = true; }
        if (f.visible) {
          if (ids[k] !== i) { ids[k] = i; indirect.needsUpdate = true; }
          mesh._multiDrawStarts[k] = row.start;
          mesh._multiDrawCounts[k++] = row.count;
        }
      }
      if (mesh._multiDrawCount !== k) { mesh._multiDrawCount = k; indirect.needsUpdate = true; }
    },
  });

  function cancel() {
    if (!next) return;
    next.steps.return();
    if (next.geometry && next.geometry !== current.geometry) retireSkyline(next.geometry);
    next = null;
  }
  function target(x, z) {
    if (!within(next, x, z, pad - lead)) {
      cancel();
      next = { x, z };
      next.steps = pack(next);
    }
    return next;
  }
  function prepare(x, z) {
    if (!focus || within(current, x, z, current.pad - lead)) return cancel();
    const p = target(x, z);
    return p.ready ||= work.run(p.steps);
  }
  function update(x, z) {
    if (!focus) return;
    if (within(current, x, z, current.pad - lead)) {
      if (!next?.geometry) return;
      // A cancelled trip or a U-turn must not leave a second city in memory.
      if (!within(next, x, z, pad - lead)) return cancel();
    }
    // Start well before any missing building can be seen. The old draw
    // remains valid until the swap. Only unannounced jumps can outrun it.
    const p = target(x, z);
    if (!p.geometry) {
      if (within(current, x, z, current.pad)) {
        p.ready ||= work.run(p.steps);
        return;
      }
      runAll(p.steps);
    }
    if (next.geometry !== current.geometry) retireSkyline(current.geometry);
    current = p;
    next = null;
    mesh.geometry = current.geometry;
    mesh.visible = !!current.rows.length;
    mesh._multiDrawCount = 0;
  }
  function dispose() {
    cancel();
    focus = null;
    retireSkyline(current.geometry);
    matrices.dispose();
    indirect.dispose();
  }
  return { mesh, prepare, update, dispose };
}
