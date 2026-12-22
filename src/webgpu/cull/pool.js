// Cluster store: the static ground and buildings, culled and drawn by the GPU.
//
// It answers the same calls as src/shell-pool.js, so the streamer does not know which one it has:
//   prepare(name, material, receiveShadow, castShadow, pack, proxy, sliced)  generator, returns a handle or null
//   stage(handles, tx, tz, tileSize, ready)   hold handles back until all of them are uploaded
//   recolor(handle, colors), free(handle), prime(renderer, camera), advance(renderer, camera), pending
// createClusterPool returns null on the WebGL 2 backend. The streamer then draws one mesh per
// material and tile, as before.
//
// What a material may count on: nothing here is special to it. Each page is one ordinary Mesh with
// ordinary vertex attributes in shared buffers (position, normal, color, uv, surfaceDetail, and any
// others in pack.attributes = { name: { array, itemSize, normalized } }), an identity world matrix, and an
// index buffer that the GPU fills with the clusters this camera sees. Any material or NodeMaterial
// works, including attribute('name') and positionNode. Two rules:
//   - positions are world positions. A chunk stored around its own origin passes pack.offset = [x, y, z].
//   - a positionNode that moves vertices by more than a few centimetres needs pack.margin in metres,
//     which widens the boxes. Only OCCLUDES below hides other things, and it must not move or be cut away.
// Nothing is waited for: a tile appears once uploaded, a mesh once its pipeline exists (async-pipelines.js).
//
// Per camera and frame (gpu.js, shaders.js): occluders seen last time are drawn into a depth texture with
// this frame's camera, the texture is folded into a farthest-depth pyramid, then all clusters are tested
// against it. Because the depth belongs to the same camera pose as the picture, a quick turn or a step
// around a corner cannot make anything pop. Shadow cameras use the same path without the depth test.
import { BufferAttribute, BufferGeometry, IndirectStorageBufferAttribute, Mesh, Sphere, Vector3 } from 'three/webgpu';
import { CullGPU } from './gpu.js';
import { regroup, split } from './clusters.js';
import { asyncPipelines } from './async-pipelines.js';

const ATTRIBUTES = [['position', 'pos', 3], ['surfaceDetail', 'detail', 1], ['normal', 'norm', 3], ['color', 'col', 3], ['uv', 'uv', 2]];
// Bytes sent per frame. A tile of a dense district is about 2 MiB.
const BUDGET = 6 << 20;
// First size of a page in vertices. One page is one draw, but its buffers are cleared at once.
const PAGE = { wall: 1 << 19, road: 1 << 19, terrain: 1 << 18 };
const RANGES = 1024;
// Which vertices may hide things. The wall shader cuts away faces whose uv.y is negative
// (src/streamer.js t45v). Ground, glass and shops have holes or lie flat, so they hide nothing.
const OCCLUDES = { wall: pack => pack.uv ? v => pack.uv[v * 2 + 1] >= 0 : () => true };

// Free intervals, sorted, first fit. Neighbours merge when given back.
const take = (free, n) => {
  for (let i = 0; i < free.length; i++) if (free[i][1] >= n) {
    const f = free[i], at = f[0];
    f[0] += n; if (!(f[1] -= n)) free.splice(i, 1);
    return at;
  }
  return -1;
};
const give = (free, at, n) => {
  let i = free.findIndex(f => f[0] > at);
  if (i < 0) i = free.length;
  free.splice(i, 0, [at, n]);
  if (i + 1 < free.length && at + n === free[i + 1][0]) { free[i][1] += free[i + 1][1]; free.splice(i + 1, 1); }
  if (i && free[i - 1][0] + free[i - 1][1] === at) { free[i - 1][1] += free[i][1]; free.splice(i, 1); }
};

export function createClusterPool(root, scene, present, fast, renderer = globalThis.__koopRenderer) {
  if (!renderer?.backend?.isWebGPUBackend || !renderer.backend.device) return null;
  const { backend } = renderer, { device } = backend, gpu = new CullGPU(renderer);
  const options = {
    enabled: true, occlusion: true,
    tiny: .5,          // pixels: smaller clusters are left out
    bigOccluder: 96,   // pixels: large walls hide things even if they were not seen the frame before
    depthScale: 1,     // occluder depth size against the picture. Lower it on slow devices.
  };
  const pools = new Map(), pages = [], pending = new Set();
  let revision = 0, budgetFrame = NaN, sent = 0, revealed = 0, primed = false;
  asyncPipelines(renderer, scene);

  // A vertex attribute whose data lives only on the GPU. Three asks for a buffer and finds this one.
  const external = (attribute, count, buffer) => { attribute.count = count; backend.get(attribute).buffer = buffer; return attribute; };

  function makePage(pool, vertices, indices, clusters) {
    const U = GPUBufferUsage, geometry = new BufferGeometry(), streams = new Map();
    for (const { name, itemSize, type, normalized } of pool.streams) {
      const buffer = gpu.buffer('vertex ' + name, vertices * itemSize * type.BYTES_PER_ELEMENT, U.VERTEX | U.COPY_DST);
      geometry.setAttribute(name, external(new BufferAttribute(new type(itemSize), itemSize, normalized), vertices, buffer));
      streams.set(name, buffer);
    }
    geometry.boundingSphere = new Sphere(new Vector3(), 1e6);
    const mesh = new Mesh(geometry, pool.material);
    const page = {
      name: pool.name, mesh, streams, positions: streams.get('position'),
      source: gpu.buffer('source index', indices * 4, U.STORAGE | U.COPY_DST),
      vertexFree: [[0, vertices]], indexFree: [[0, indices]], indexCap: indices,
      clusterCap: clusters, clusterFree: [[0, clusters]], clusterTop: 0,
      rangeCap: RANGES, rangeFree: Array.from({ length: RANGES }, (_, i) => RANGES - 1 - i), ranges: new Set(),
      casts: false, solid: !!OCCLUDES[pool.name], doubleSided: pool.material.side === 2,
      wrap(p) {
        p.indexAttribute = external(new BufferAttribute(new Uint32Array(3), 1), indices, p.index);
        p.argsAttribute = external(new IndirectStorageBufferAttribute(1, 5), 1, p.args);
      },
      unwrap(p) { backend.delete(p.indexAttribute); backend.delete(p.argsAttribute); },
    };
    const outer = [];
    // Three compiles against an index, so there is one even before the first cull.
    geometry.setIndex(new BufferAttribute(new Uint32Array(3), 1));
    Object.assign(mesh, {
      name: 'clusters ' + pool.name, frustumCulled: false, visible: false, castShadow: false, receiveShadow: pool.receive,
      renderOrder: pool.material.userData.ro | 0, raycast() {},
      onBeforeRender(r, s, camera) {
        const p = gpu.views.get(camera)?.pages.get(page);
        outer.push(geometry.index, geometry.indirect);
        // No lists for this camera means no cull ran for it. Draw nothing rather than another camera's view.
        geometry.setIndex(p ? p.indexAttribute : none.index); geometry.setIndirect(p ? p.argsAttribute : none.args);
      },
      // The shadow map is drawn in the middle of drawing the first object that receives it. Put its lists back.
      onAfterRender() { geometry.setIndirect(outer.pop()); geometry.setIndex(outer.pop()); },
    });
    gpu.addPage(page);
    root.add(mesh); pages.push(page); pool.pages.push(page);
    return page;
  }
  const none = { index: new BufferAttribute(new Uint32Array(3), 1), args: new IndirectStorageBufferAttribute(new Uint32Array(5), 5) };

  function* prepare(name, material, receive, cast, pack, proxy, sliced) {
    const { pos, idx, offset, margin = 0 } = pack;
    if (!pos?.length || !idx?.length) return null;
    const streams = ATTRIBUTES.filter(a => pack[a[1]]).map(([name, key, itemSize]) => ({ name, itemSize, array: pack[key], normalized: false }));
    for (const [name, a] of Object.entries(pack.attributes || {})) streams.push({ name, itemSize: a.itemSize, array: a.array, normalized: !!a.normalized });
    // WebGPU copies whole 4 byte words. Leave odd layouts to an ordinary mesh.
    if (streams.some(s => s.array.BYTES_PER_ELEMENT * s.itemSize % 4)) return null;
    for (const s of streams) s.type = s.array.constructor;
    if (offset) { const moved = streams[0].array = new Float32Array(pos); for (let i = 0; i < moved.length; i++) moved[i] += offset[i % 3]; }
    const vertices = pos.length / 3, indices = idx.length, world = streams[0].array;
    let order = idx instanceof Uint32Array ? idx : new Uint32Array(idx);
    if (name === 'terrain' || name === 'plaza') order = yield* regroup(world, order, sliced);
    const { n, data } = yield* split(world, order, OCCLUDES[name]?.(pack), sliced);

    const key = name + (receive ? 1 : 0) + material.uuid + streams.map(s => s.name + s.type.name + s.itemSize);
    let pool = pools.get(key), page, vs, is, cs;
    if (!pool) pools.set(key, pool = { name, material, receive: !!receive, streams: streams.map(({ array, ...s }) => s), pages: [] });
    for (const p of pool.pages) {
      if (!p.rangeFree.length || (vs = take(p.vertexFree, vertices)) < 0) continue;
      if ((is = take(p.indexFree, indices)) >= 0) {
        if ((cs = take(p.clusterFree, n)) >= 0) { page = p; break; }
        give(p.indexFree, is, indices);
      }
      give(p.vertexFree, vs, vertices);
    }
    if (!page) {
      const v = Math.max(PAGE[name] || 1 << 16, vertices), i = Math.max(v * 1.6 | 0, indices);
      page = makePage(pool, v, i, Math.max(i / 150 | 0, n));
      vs = take(page.vertexFree, vertices); is = take(page.indexFree, indices); cs = take(page.clusterFree, n);
    }
    const id = page.rangeFree.pop(), F = new Float32Array(data.buffer);
    for (let c = 0; c < data.length; c += 8) {
      if (margin) for (let k = 0; k < 3; k++) { F[c + k] -= margin; F[c + 4 + k] += margin; }
      data[c + 3] += is; data[c + 7] = (data[c + 7] | id << 10) >>> 0;
    }
    page.clusterTop = Math.max(page.clusterTop, cs + n);
    const handle = { page, id, vs, nv: vertices, is, ni: indices, cs, nc: n, cast: !!cast, vis: proxy, state: 0, ok: undefined };
    handle.q = streams.map(s => [page.streams.get(s.name), vs * s.itemSize * s.array.BYTES_PER_ELEMENT, s.array]);
    handle.q.push([page.source, is * 4, order], [page.clusterBuffer, cs * 32, data]);
    page.ranges.add(handle); pending.add(handle);
    return handle;
  }

  const blank = new Uint32Array(1024);
  function free(r) {
    const { page } = r;
    if (!page.ranges.delete(r)) return;
    pending.delete(r); r.q = r.batch = null;
    if (r.state) device.queue.writeBuffer(page.rangeBuffer, r.id * 8, blank, 0, 2);
    // The slots may be drawn from again under another range, so their counts go to zero first.
    for (let at = 0; at < r.nc * 8; at += blank.length) device.queue.writeBuffer(page.clusterBuffer, r.cs * 32 + at * 4, blank, 0, Math.min(blank.length, r.nc * 8 - at));
    give(page.vertexFree, r.vs, r.nv); give(page.indexFree, r.is, r.ni); give(page.clusterFree, r.cs, r.nc);
    page.rangeFree.push(r.id);
    if (!page.ranges.size) page.clusterTop = 0;
    revision++;
  }

  function stage(handles, tx, tz, tile, ready) {
    const batch = { x: (tx + .5) * tile, z: (tz + .5) * tile, half: tile / 2, ready, left: 0 };
    for (const r of handles) if (!r.p) { r.ok = 0; if (r.q) { r.batch = batch; batch.left++; } }
    if (!batch.left) ready();
  }

  function recolor(r, colors) {
    if (!r.page.ranges.has(r) || colors.length !== r.nv * 3) return;
    const buffer = r.page.streams.get('color'), job = [buffer, r.vs * 12, colors], q = r.q ||= [], i = q.findIndex(j => j[0] === buffer);
    if (i < 0) q.unshift(job); else q[i] = job;
    pending.add(r);
  }

  // Near tiles first, a few MiB per frame. Same order and limits as the WebGL pool.
  function upload(camera) {
    const limit = fast?.() ? 3 : Infinity;
    if (!pending.size || sent >= BUDGET || revealed >= limit) return;
    const eye = camera.position, order = [], ready = [];
    for (const r of pending) {
      const b = r.batch;
      if (b) {
        const dx = Math.max(0, Math.abs(eye.x - b.x) - b.half), dz = Math.max(0, Math.abs(eye.z - b.z) - b.half);
        r.priority = dx * dx + dz * dz - b.half * .001;
      } else r.priority = r.ok ? -1 : Infinity;
      order.push(r);
    }
    order.sort((a, b) => a.priority - b.priority);
    for (const r of order) {
      const { q } = r;
      while (q.length && sent < BUDGET) {
        const job = q[0], [buffer, at, data] = job, left = BUDGET - sent;
        if (data.byteLength > left) {
          if (r.ok && data.byteLength <= BUDGET) break; // a visible colour change goes in one piece
          const part = data.subarray(0, (left >> 2 << 2) / data.BYTES_PER_ELEMENT);
          device.queue.writeBuffer(buffer, at, part);
          job[1] += part.byteLength; job[2] = data.subarray(part.length);
          sent = BUDGET;
          break;
        }
        device.queue.writeBuffer(buffer, at, data); sent += data.byteLength;
        q.shift();
      }
      if (!q.length) {
        pending.delete(r); r.q = null;
        const b = r.batch; r.batch = null;
        if (b) { if (!--b.left) { ready.push(b.ready); revealed++; } }
        else if (r.ok !== 0) r.ok = 1;
      }
      if (sent >= BUDGET || revealed >= limit) break;
    }
    if (ready.length) { if (present) present(ready, camera); else for (const fn of ready) fn(); }
  }

  // Visibility lives on the proxies, which game code toggles at will.
  const word = new Uint32Array(2);
  function flush() {
    for (const page of pages) {
      let drawn = false, casts = false;
      for (const r of page.ranges) {
        const state = r.ok && r.vis.visible ? r.cast ? 3 : 1 : 0;
        if (state) { drawn = true; casts ||= r.cast; }
        if (state === r.state) continue;
        r.state = word[0] = state; word[1] = r.vs;
        device.queue.writeBuffer(page.rangeBuffer, r.id * 8, word);
        revision++;
      }
      page.mesh.visible = drawn; page.mesh.castShadow = page.casts = casts;
    }
  }

  const before = scene.onBeforeRender;
  scene.onBeforeRender = function (r, s, camera, target, ...rest) {
    const shadow = !!s.overrideMaterial?.isShadowPassMaterial;
    // A shadow pass runs inside the picture that asked for it. Both must see the same city.
    if (!shadow) {
      if (budgetFrame !== r.info.frame) { budgetFrame = r.info.frame; sent = revealed = 0; }
      upload(camera);
      flush();
    }
    if (pages.length) gpu.cull(camera, pages, { shadow, revision, target, options });
    return before?.call(this, r, s, camera, target, ...rest);
  };

  const pool = {
    prepare, stage, recolor, free, options, gpu,
    get pending() { return pending.size; },
    // During the fade no frame is drawn yet. Send two frames' worth.
    async prime(_, camera, frame = requestAnimationFrame) {
      if (primed) return;
      primed = true;
      for (let i = 0; i < 2 && pending.size; i++) { await new Promise(frame); sent = revealed = 0; upload(camera); }
    },
    advance(_, camera) { if (!pending.size) return true; sent = revealed = 0; upload(camera); return sent > 0; },
    // await __koopCull.stats(camera): what the store holds and what the GPU chose for that camera last time.
    async stats(camera) {
      const chosen = await gpu.read(camera);
      return pages.map(p => {
        let triangles = 0, clusters = 0;
        for (const r of p.ranges) if (r.state) { triangles += r.ni / 3; clusters += r.nc; }
        const c = chosen.find(c => c.page === p);
        return { name: p.name, clusters, triangles, drawnClusters: c?.clusters ?? 0, drawnTriangles: c?.triangles ?? 0 };
      });
    },
  };
  globalThis.__koopCull = pool;
  return pool;
}
