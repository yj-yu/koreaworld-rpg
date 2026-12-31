// 청크 셸 멀티 드로우 풀: 청크마다 재질별로 따로 그리던 벽,디테일,유리,상가 띠,도로 메시를
// (재질, receiveShadow, 속성 구성)별 공유 버퍼 페이지에 복사하고, 페이지당 멀티 드로우 1회(WEBGL_multi_draw)로 그린다.
// 렌더러의 isBatchedMesh 경로를 항등 행렬 텍스처로 재사용 → 셰이더 결과는 개별 메시와 동일(batchingMatrix = I).
// 카메라(주,그림자)마다 청크 경계 구 절두체 컬링 + 그림자 패스엔 castShadow 범위만, 드로우 0이면 DC 없음.
// 근거리 디테일(det) 거리 컬링 등은 범위별 프록시 Object3D의 visible을 따른다.
// 메모리: 페이지 CPU 배열을 두지 않는다, three가 작은 배열로 GL 버퍼를 만든 직후(onUploadCallback) 전체 용량으로 bufferData(크기)만 잡고,
// 청크 데이터는 COPY_WRITE_BUFFER 바인딩으로 bufferSubData(VAO 상태 무관) → 벽,디테일,유리 CPU 사본이 사라져 힙이 오히려 준다.
// [ARCH-3d JS 감량] tex*planes*inSphere*fr은 arch-instancing(지연 청크)과 공유.
import { spent, whole, onCard } from './spent.js';
import * as THREE from './three-ns.js';
import { DataTexture } from 'three';
import { runs, packNormals, STEP, RUN, RCELL, ROAD_REACH, rcKey, chunkBounds, roadCells } from '../public/lib/tile-ready.js';
import { meterView, farPatch, colorsToBytes } from './meter-view.js';

// The same tile preparation path serves raw meshes and collision data when the builder did not finish them.
export { RCELL, ROAD_REACH, rcKey, chunkBounds, roadCells as prepareRoadCells };

const ATTRS = [['position', 'pos', 3], ['surfaceDetail', 'detail', 1], ['normal', 'norm', 3], ['color', 'col', 3], ['uv', 'uv', 2]];
const MAXD = 4096; // 페이지,패스당 최대 드로우(64² ID 텍스처)
export const fr = new THREE.Frustum();
const pm = new THREE.Matrix4();
// 정사각 DataTexture: per 4 = 행렬(폭 4의 배수, RGBA Float), 1 = 색(RGBA Float, 1로 채움), int = ID(R32UI). 1023/1015 = RGBAFormat/FloatType, 1029/1014 = RedIntegerFormat/UnsignedIntType
export const tex = (n, per, int) => {
  let s = Math.ceil(Math.sqrt(n * per));
  if (per > 3) s = Math.max(4, Math.ceil(s / 4) * 4);
  const t = int ? new DataTexture(new Uint32Array(s * s), s, s, 1029, 1014) : new DataTexture(new Float32Array(s * s * 4).fill(1), s, s, 1023, 1015);
  t.needsUpdate = true;
  return t;
};
export const planes = (cam, w) => fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(w)).planes;
export const inSphere = (P, x, y, z, r) => {
  for (const p of P) if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r) return false;
  return true;
};
function* surveyColors(a, sliced) {
  const data = new Uint8Array(a.length), step = sliced ? STEP * 3 : Math.max(1, a.length);
  let done = false;
  try {
    for (let i = 0; i < a.length; i += step) {
      if (!colorsToBytes(data, a, i, Math.min(a.length, i + step))) return null;
      if (i + step < a.length) yield;
    }
    done = true;
    return data;
  } finally {
    if (!done) spent(data);
  }
}
// Every run is a call for the driver: draw through a hidden gap shorter than this many indices.
const GAP = 384;
// Shell runs store the two corners four numbers apart, tree stands three.
export const inBox = (P, B, lo, hi = lo + 4, margin = .01) => {
  for (const { normal: n, constant } of P) if (n.x * B[n.x < 0 ? lo : hi] + n.y * B[(n.y < 0 ? lo : hi) + 1] + n.z * B[(n.z < 0 ? lo : hi) + 2] + constant < -margin) return false;
  return true;
};
// 첫 맞춤 빈 구간 할당/반납(인접 구간 병합)
// A free interval at the end has no bytes worth carrying to a larger buffer.
const used = (F, cap) => {
  const last = F[F.length - 1];
  return last && last[0] + last[1] === cap ? last[0] : cap;
};
const give = (F, s, n) => {
  // take() keeps the list ordered. A released interval can only touch its
  // two neighbours, even if several generations retire on the same frame.
  let lo = 0, hi = F.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (F[mid][0] < s) lo = mid + 1;
    else hi = mid;
  }
  const prev = F[lo - 1], next = F[lo];
  if (prev && prev[0] + prev[1] === s) {
    prev[1] += n;
    if (next && s + n === next[0]) {
      prev[1] += next[1];
      F.splice(lo, 1);
    }
  } else if (next && s + n === next[0]) {
    next[0] = s;
    next[1] += n;
  } else F.splice(lo, 0, [s, n]);
};

// Keep the hot typed-array loop out of the resumable generator.
function rebaseIndices(dst, src, base, start, end) {
  for (let i = start; i < end; i++) dst[i] = src[i] + base;
}

// Phone memory (2026-12-22, phone setting at Gangnam): the pages held 210 MB of GPU buffers for 34 MB of tiles, four of them
// empty since a shadow setting change at start, and iOS reloads the page when memory runs out. Phones get half-size pages
// (one wall page still holds Gangnam), and a page left empty for EMPTY_MS is released; the next tile there makes a new one.
export const SMALL = globalThis.__koopLite || typeof matchMedia === 'function' && !/[?&]touch=0/.test(globalThis.location?.search || '')
  && (/[?&](touch|lowspec)=1/.test(globalThis.location?.search || '') || matchMedia('(pointer: coarse)').matches) ? 1 : 0;
export const EMPTY_MS = 30e3;

export function createShellPool(root, scene, present, fast, horizon, now = () => performance.now()) {
  const pools = new Map(), I4 = new THREE.Matrix4();
  let MT, IT, gl, upF = -1, upB = 0, revealed = 0, changed = 0;
  const UPB = 6 << 20, FAST_REVEALS = 3;
  let quota = FAST_REVEALS, nextQuota = FAST_REVEALS, light = 0;
  // Several tiles can return the same size in one draw. Keep exact fits,
  // dropping the oldest first to stay below 2 MiB even after a long flight.
  const indexBuffers = [];
  let retained = 0;
  function indexBuffer(size) {
    for (let i = indexBuffers.length - 1; i >= 0; i--) if (indexBuffers[i].byteLength === size) {
      retained -= size;
      return indexBuffers.splice(i, 1)[0];
    }
    return new ArrayBuffer(size);
  }
  const recycle = a => {
    const b = a.buffer;
    if (b.byteLength > 1 << 20) return void spent(a);
    while (indexBuffers.length >= 32 || retained + b.byteLength >= 2 << 20) {
      const old = indexBuffers.shift(); retained -= old.byteLength;
      old.transfer?.(0); // pushed out of the pool: nobody holds it, so it does not wait for the collector
    }
    indexBuffers.push(b);
    retained += b.byteLength;
  };
  // One depth map can outlive several occupants of a buffer slot.
  // Check the light's box only when a casting range enters or leaves.
  function change(r, gone) {
    const held = r.page.held;
    if (!held || !r.ok || !r.cast) return;
    if (gone ? r.saved === held.frame : insideLight(r, held.planes)) held.change(r.page.m, gone);
  }
  // The GPU may finish a wall before the streamer commits its tile.
  // Notice it once on reveal, including details sharing the wall page.
  function shown(ranges, detail) {
    for (const r of ranges) if (r.cast) {
      if (r.vis === detail) detail.userData.shellShade = () => change(r, !detail.visible);
      if (r.vis.visible) change(r, false);
    }
  }

  // Upload in tile order, not material order. Otherwise every distant wall
  // could go up before the pavement under the camera. Build the draw lists
  // only after the GL writes, so shadows and the main pass see the same city.
  const pending = new Set(), order = [], ready = [];
  function stage(handles, tx, tz, size, ready, trees = 0, retiring = 0) {
    // A hillside can cost more to repack than to upload. Budget another
    // small tile per 8 KiB of incoming or retiring tree matrices. A single
    // tile always fits a fresh frame, even at the densest site.
    const weight = Math.min(FAST_REVEALS, 1 + Math.floor(trees / 128));
    // Count both generations. Retiring a proxy or tree patch also costs
    // work in the draw where its replacement becomes visible.
    const parts = handles.length + retiring;
    const batch = { x: (tx + .5) * size, z: (tz + .5) * size, half: size / 2, ready, weight, parts, left: 0 };
    for (const r of handles) if (!r.p) {
      r.ok = 0;
      if (r.q) { r.batch = batch; batch.left++; }
    }
    if (!batch.left) ready();
  }

  // Resolved storefronts use the existing colour stream. If planning finished
  // while uploading, replace the whole job, including any already sent prefix.
  function recolor(r, colors) {
    if (!r.page.ranges.has(r) || colors.length !== r.nv * 3) return;
    const bytes = r.page.m.geometry.attributes.color.words * 4;
    const data = bytes === 3 ? surveyColors(colors, false).next().value : colors;
    if (!data) return;
    const job = ['color', r.vs * bytes, data, false, data !== colors];
    const q = r.q ||= [], i = q.findIndex(j => j[0] === 'color');
    if (i < 0) q.unshift(job); // keep the recyclable index job last
    else {
      if (q[i][4] && q[i][2].buffer !== data.buffer) spent(q[i][2]);
      q[i] = job;
    }
    pending.add(r);
  }

  function upload(renderer, camera) {
    const f = renderer.info?.render?.frame ?? NaN, flying = fast?.();
    if (!flying) { nextQuota = FAST_REVEALS; light = 0; }
    if (upF !== f) { upF = f; upB = revealed = changed = 0; quota = nextQuota; }
    // Many tiny tiles fit in 6 MiB after a turn. Each visibility change also
    // retires a scene node, masks the skyline and repacks visible trees.
    // Keep later tiles queued, still cancellable, in camera priority order.
    const limit = flying ? quota : Infinity;
    if (!pending.size || upB === UPB || revealed >= limit) return;
    const W = gl.COPY_WRITE_BUFFER, pos = camera.position;
    for (const r of pending) {
      if (r.page.buf.size !== r.page.n) continue; // three creates each page on first draw
      const b = r.batch;
      if (b) {
        const dx = Math.max(0, Math.abs(pos.x - b.x) - b.half);
        const dz = Math.max(0, Math.abs(pos.z - b.z) - b.half);
        r.priority = dx * dx + dz * dz - b.half * .001;
      } else r.priority = r.ok ? -1 : Infinity; // late visible updates before uncommitted ranges
      order.push(r);
    }
    order.sort((a, b) => a.priority - b.priority);
    for (const r of order) {
      // Defer only the final range. It still belongs to the batch and can
      // be cancelled if the next frame takes us elsewhere.
      // A dense tile can outweigh the reduced quota. Let it finish on
      // its own or it could keep every tile behind it in the queue.
      if (flying && revealed && r.batch?.left === 1 &&
          (revealed + r.batch.weight > limit || changed + r.batch.parts > 9)) break;
      const q = r.q, g = r.page.m.geometry;
      while (q.length && upB < UPB) {
        // A page may have grown since this upload started.
        const job = q[0], [name, off, data, rebased] = job;
        gl.bindBuffer(W, r.page.buf.get(name ? g.attributes[name] : g.index));
        const left = UPB - upB;
        if (data.byteLength > left) {
          if (r.ok && data.byteLength <= UPB) break; // defer a complete visible colour change
          // A preceding RGB upload can leave fewer than four bytes.
          // Finish each word before advancing the destination offset.
          const count = Math.floor(left / data.BYTES_PER_ELEMENT);
          if (count) {
            gl.bufferSubData(W, off, data.subarray(0, count));
            job[1] += count * data.BYTES_PER_ELEMENT; job[2] = data.subarray(count);
          }
          upB = UPB;
          break;
        }
        gl.bufferSubData(W, off, data); upB += data.byteLength;
        if (rebased) recycle(data); else if (job[4]) spent(data);
        q.shift();
      }
      if (!q.length) {
        pending.delete(r); r.q = null;
        if (r.pack) { onCard(r.pack); r.pack = null; }
        const b = r.batch; r.batch = null;
        if (b) {
          if (!--b.left) { ready.push(b.ready); revealed += b.weight; changed += b.parts; }
        }
        else if (r.ok !== 0) r.ok = 1; // colour-only update can finish before a held batch
      }
      if (upB === UPB || revealed >= limit) break;
    }
    if (order.length) { gl.bindBuffer(W, null); order.length = 0; }
    if (ready.length) {
      if (present && flying) {
        // Measure the actual skyline and forest swap, independently of GL
        // uploads. At half the 1.8 ms budget leave room for a denser tile.
        // Recover after four light batches. Other passes keep this frame's
        // quota, even when the next frame can afford another tile.
        const start = now();
        present(ready, camera);
        const cost = now() - start;
        if (cost >= .9) nextQuota = cost >= 1.35 ? 1 : Math.max(1, ready.length - 1);
        if (cost >= .45) light = 0;
        else if (quota < FAST_REVEALS && revealed >= quota && ++light === 4) { nextQuota = quota + 1; light = 0; }
      } else if (present) present(ready, camera);
      else for (const fn of ready) fn();
      ready.length = 0;
    }
  }
  // The graphics card keeps the only copy. After a lost context three makes empty pages again,
  // and main.js drops the chunks so that the streamer fills them.
  const watch = () => gl.canvas.addEventListener('webglcontextlost', () => {
    for (const pool of pools.values()) for (const { buf } of pool.pages) {
      for (const at of buf.keys()) { at.isGLBufferAttribute = false; at.buffer = null; }
      buf.clear();
    }
  });
  const sb = scene.onBeforeRender;
  scene.onBeforeRender = function (r, s, camera, ...a) {
    if (!gl) { gl = r.getContext(); watch(); }
    upload(r, camera);
    cutLater();
    if (horizon && camera.userData.main) {
      horizon.update(camera);
      r.occluded = horizon.hides;
    }
    return sb.call(this, r, s, camera, ...a);
  };
  // Rooms and other scenes shown through the same camera are not behind these buildings.
  if (horizon) {
    const sa = scene.onAfterRender;
    scene.onAfterRender = function (r, ...a) { r.occluded = undefined; return sa?.call(this, r, ...a); };
  }
  // Static shells share the snapped light projection. Reuse the plane
  // tests until that projection moves. Visibility and upload readiness
  // remain live, and animated casters still render on every shadow pass.
  const lightMatrix = new THREE.Matrix4(), lightFrustum = new THREE.Frustum();
  let revision = 0;
  function casts(r, P) {
    if (r.revision === revision) return r.inside;
    r.revision = revision;
    return r.inside = insideLight(r, P);
  }
  function insideLight(r, P) {
    const b = r.box;
    if (b) for (const plane of P) {
      const {x,y,z} = plane.normal;
      if (x*b[x<0?0:3]+y*b[y<0?1:4]+z*b[z<0?2:5]+plane.constant < -.01) return false;
    }
    return inSphere(P, r.x, r.y, r.z, r.rad);
  }
  // A run can extend past its triangles. Enclose the immutable run boxes
  // themselves, then test the least favourable corner against each plane.
  // Small ranges cost less to test individually.
  function runsInside(r, P) {
    const F = r.runs;
    if (F.length < 8 * 8) return false;
    if (r.enclosed !== F) {
      const B = r.bounds = F.slice(0, 8);
      for (let i = 8; i < F.length; i += 8) for (let j = 0; j < 3; j++) {
        B[j] = Math.min(B[j], F[i + j]);
        B[j + 4] = Math.max(B[j + 4], F[i + j + 4]);
      }
      r.enclosed = F;
      for (const j of [0, 1, 2, 4, 5, 6]) if (!Number.isFinite(B[j])) r.bounds = null;
    }
    return r.bounds && inBox(P, r.bounds, 4, 0);
  }
  const list = (page, cam, shadow) => {
    const m = page.m, S = m._multiDrawStarts, C = m._multiDrawCounts;
    let k = 0, P, write, copied;
    if (shadow) {
      pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      if (!revision || !lightMatrix.equals(pm)) {
        lightFrustum.setFromProjectionMatrix(lightMatrix.copy(pm));
        revision++;
      }
      P = lightFrustum.planes;
      write = cam.userData?.keptShell;
      if (write) page.held = write;
      copied = cam.userData?.shellCopy;
    } else P = planes(cam, I4);
    // Keep one entry per remaining range before splitting a visible
    // patch. Otherwise the last tile on a busy page can disappear.
    let limit = MAXD - page.ranges.size;
    for (const r of page.ranges) {
      limit++;
      // When a page grows between copies, draw only ranges that were
      // missing from the restored depth. The far sun still sees all of them.
      if (!r.ok || !r.vis.visible || shadow && (!r.cast || copied && r.saved === copied)) continue;
      if (shadow ? !casts(r, P) : !inSphere(P, r.x, r.y, r.z, r.rad)) continue;
      if (write) r.saved = write.frame;
      const hide = horizon && !shadow && cam.userData?.main;
      const F = r.runs, bands = r.bands;
      if (!F || F.length !== r.firsts.length || k > limit - (bands ? bands.cap : F.length / 8)) { S[k] = r.is * 4; C[k++] = bands ? bands.near : r.ni; }
      else for (let inside = runsInside(r, P), o = 0, U = r.firsts, at = -1e9, end = -1e9, next = bands?.start ?? -1; o < F.length; o += 8) {
        // A full survey tests the whole square first. Draw its one far
        // range or visit its close cells, never both.
        const group = o === next;
        if (group) next += bands.stride;
        if ((!inside && !inBox(P, F, o)) || (hide && horizon.shellRun(r, o))) {
          if (group) o = next - 8;
          continue;
        }
        let start = U[o + 3], count = U[o + 7];
        if (bands && bands.far[o / 4 + 1] && farPatch(bands, F, o, cam)) {
          start = bands.far[o / 4]; count = bands.far[o / 4 + 1];
          if (group) o = next - 8;
        } else if (group) {
          if ((hide && horizon.walls !== 0) || (!inside && !inBox(P, F, o + 4, o))) continue;
          o = next - 8; // completely inside, draw the close square as a single span
        }
        // Alternate runs can be out of order. Never bridge a skipped
        // patch or draw a second copy when switching detail.
        if (bands ? start !== end : start - end > GAP) { at = start; S[k++] = (r.is + at) * 4; }
        end = start + count; C[k - 1] = end - at;
      }
      if (k === MAXD) break;
    }
    // three creates a page's GL buffers on its first draw and upload() waits for them, while no range is ok before its upload:
    // keep one zero-length draw until then, or the empty draw skip (scripts/vite-three-lean.mjs) holds the page back for good.
    if (!k && page.buf.size !== page.n) { S[0] = C[0] = 0; k = 1; }
    m._multiDrawCount = k;
  };
  const own = (at, buffer, idx) => Object.assign(at, {
    isGLBufferAttribute: true, buffer,
    type: idx ? gl.UNSIGNED_INT : at.array instanceof Uint8Array ? gl.UNSIGNED_BYTE : at.normalized ? gl.SHORT : gl.FLOAT,
    elementSize: at.array.BYTES_PER_ELEMENT,
  });
  // Keep the enlarged buffer. A new attribute identity tells Three to
  // rebind every cached VAO, even on pages first drawn after startup.
  function grow(page, kind, n, keep) {
    const from = page[kind];
    if (page.buf.size) {
      const R = gl.COPY_READ_BUFFER, W = gl.COPY_WRITE_BUFFER, g = page.m.geometry, idx = kind === 'icap';
      try {
        for (const [name, at] of idx ? [['', g.index]] : Object.entries(g.attributes)) {
          const buffer = page.buf.get(at), size = n * at.words * 4;
          gl.bindBuffer(R, buffer);
          if (!keep) { gl.bufferData(R, size, gl.STATIC_DRAW); continue; }
          const target = gl.createBuffer();
          if (!target) return false; // keep all old reservations valid
          if (idx) {
            // Index copies require another element buffer. Its binding
            // belongs to the active VAO, which may draw another mesh.
            const E = gl.ELEMENT_ARRAY_BUFFER, e = gl.getParameter(E + 2);
            gl.bindBuffer(E, target); gl.bindBuffer(E, e);
          }
          gl.bindBuffer(W, target);
          gl.bufferData(W, size, gl.STATIC_DRAW);
          gl.copyBufferSubData(R, W, 0, 0, keep * at.words * 4);
          const next = own(new THREE.BufferAttribute(at.array, at.itemSize, at.normalized), target, idx);
          next.words = at.words;
          next.onUploadCallback = at.onUploadCallback;
          if (idx) g.setIndex(next); else g.setAttribute(name, next);
          page.buf.delete(at); page.buf.set(next, target);
          gl.deleteBuffer(buffer);
        }
      } finally {
        gl.bindBuffer(R, null);
        if (keep) gl.bindBuffer(W, null);
      }
    }
    page[kind] = n;
    give(kind === 'icap' ? page.xf : page.vf, from, n - from);
    return true;
  }
  // Probe both free lists before changing either. F.length means that
  // extending the last range will fit. A rejected page never grows.
  function room(page, kind, n) {
    const F = kind === 'icap' ? page.xf : page.vf;
    for (let i = 0; i < F.length; i++) if (F[i][1] >= n) return i;
    if (page.buf.size && page.buf.size !== page.n) return -1;
    return used(F, page[kind]) + n <= page.max[kind] ? F.length : -1;
  }
  function take(page, kind, n, i) {
    const F = kind === 'icap' ? page.xf : page.vf;
    if (i === F.length) {
      const cap = page[kind], keep = used(F, cap);
      if (!grow(page, kind, Math.min(page.max[kind], Math.max(keep + n, Math.ceil(cap * (SMALL ? 1.2 : 1.5)))), keep)) return -1;
      i = F.length - 1;
    }
    const f = F[i], at = f[0];
    f[0] += n;
    if (!(f[1] -= n)) F.splice(i, 1);
    return at;
  }
  const makePage = (pool, vcap, icap, max) => {
    if (!MT) { (MT = tex(1, 4)).image.data.fill(0).set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); IT = tex(MAXD, 1, 1); } // 행렬 0 = 항등, ID 전부 0
    const g = new THREE.BufferGeometry(), buf = new Map();
    let page;
    const mk = (A, sz, kind, el) => { // 작은 배열로 생성 → three가 버퍼를 만들고 바인딩한 직후 전체 용량으로 재할당
      const words = A.BYTES_PER_ELEMENT * sz / 4, at = new THREE.BufferAttribute(new A(sz), sz, A.BYTES_PER_ELEMENT < 4), T = el ? 34963 : 34962; // ELEMENT_ARRAY_BUFFER : ARRAY_BUFFER
      at.onUploadCallback = function () { buf.set(this, gl.getParameter(T + 2)); gl.bufferData(T, page[kind] * words * 4, 35044); }; // *_BINDING, STATIC_DRAW
      at.words = words;
      return at;
    };
    for (const [name, , sz] of pool.attrs) {
      const byteColor = name === 'color' && pool.rgb;
      g.setAttribute(name, name === 'normal' ? mk(Int16Array, 4, 'vcap') : mk(byteColor ? Uint8Array : Float32Array, sz, 'vcap'));
    }
    g.setIndex(mk(Uint32Array, 1, 'icap', 1));
    const m = new THREE.Mesh(g, pool.mat);
    const stride = Object.values(g.attributes).reduce((n, a) => n + a.words * 4, 0);
    page = { m, buf, stride, vcap, icap, max, n: pool.attrs.length + 1, vf: [[0, vcap]], xf: [[0, icap]], ranges: new Set() };
    Object.assign(m, {
      isBatchedMesh: true, frustumCulled: false, castShadow: true, receiveShadow: pool.recv, renderOrder: pool.mat.userData.ro | 0, boundingSphere: new THREE.Sphere(new THREE.Vector3(), 1e6),
      _matricesTexture: MT, _indirectTexture: IT, _colorsTexture: null, _multiDrawStarts: new Int32Array(MAXD), _multiDrawCounts: new Int32Array(MAXD), _multiDrawCount: 0,
      raycast() {}, onBeforeRender: (r, s, cam) => list(page, cam), onBeforeShadow: (r, o, cam, sc) => list(page, sc, 1),
    });
    root.add(m); pool.pages.push(page);
    return page;
  };
  // On phones, keep the usual 30 s cache only for small pages.
  const largePage = p => SMALL && p.stride * p.vcap + 4 * p.icap > 4 * 1024 * 1024;
  let sweeping = false;
  function free(r) {
    if (cutting?.r === r) cutting = null;
    settle(r);
    if (r.page.ranges.delete(r)) {
      if (r.ok && r.vis.visible) change(r, true);
      if (r.vis.userData?.shellShade) delete r.vis.userData.shellShade;
      if (pending.delete(r)) {
        const index = r.q[r.q.length - 1];
        if (index[3]) recycle(index[2]);
        for (const job of r.q) if (job[4]) spent(job[2]); // never went up, and nobody else reads them
        r.q = r.batch = null;
      }
      give(r.page.vf, r.vs, r.nv); give(r.page.xf, r.is, r.ni);
      if (!r.page.ranges.size) {
        r.page.empty = now();
        // One surveyed tile can occupy 30 MiB. An empty page can be
        // reused in this batch, then let it go before the next frame.
        // Free can run while the renderer still holds the page.
        if (!sweeping && largePage(r.page)) {
          sweeping = true;
          queueMicrotask(sweep);
        }
      }
    }
  }
  // Release pages that stayed empty, even if never drawn after prime() or growth.
  function sweep() {
    sweeping = false;
    const t = now();
    for (const pool of pools.values()) for (let i = pool.pages.length - 1; i >= 0; i--) {
      const page = pool.pages[i];
      if (page.ranges.size || !(t - page.empty >= EMPTY_MS || largePage(page))) continue;
      pool.pages.splice(i, 1); root.remove(page.m);
      const g = page.m.geometry;
      for (const at of [...Object.values(g.attributes), g.index]) if (at.isGLBufferAttribute && gl && at.buffer) gl.deleteBuffer(at.buffer);
      g.dispose(); page.buf.clear();
    }
  }
  if (typeof document === 'object') setInterval(sweep, 5e3).unref?.(); // between frames, never while a page is being drawn (unref: node tests exit)

  // Tiles that came in a flight, one after another once it is over and nothing waits for its upload.
  const uncut = new Map();
  let cutting = null;
  // No longer to be cut: the numbers kept for it go, where they are ours.
  function settle(r) {
    const u = uncut.get(r);
    if (!u) return;
    uncut.delete(r);
    for (const a of u.ours) spent(a);
  }
  function* afterFlight({ pos, idx, flat }, vs) {
    const result = yield* runs(pos, idx, flat, true);
    // Both terrain sorters return a new Uint32Array. The bounds above
    // needed local indices. Now offset it in place, still in slices.
    if (flat && vs) {
      const a = result[0], n = a.length;
      for (let j = 0; j < n; j += STEP * 3) {
        rebaseIndices(a, a, vs, j, Math.min(n, j + STEP * 3));
        if (j + STEP * 3 < n) yield;
      }
    }
    return result;
  }
  function cutLater() {
    if (!uncut.size || pending.size || fast?.()) return;
    if (!cutting) {
      const [r, tile] = uncut.entries().next().value;
      cutting = { r, flat: tile.flat, work: afterFlight(tile, r.vs) };
    }
    const end = performance.now() + .3;
    let step;
    do step = cutting.work.next(); while (!step.done && performance.now() < end);
    if (!step.done) return;
    const { r, flat } = cutting, [idx, cut] = step.value, buffer = r.page.buf.get(r.page.m.geometry.index);
    cutting = null;
    if (flat) {
      if (buffer) { // Upload the whole new order before changing the visible ranges.
        gl.bindBuffer(gl.COPY_WRITE_BUFFER, buffer);
        gl.bufferSubData(gl.COPY_WRITE_BUFFER, r.is * 4, idx);
        gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
      }
      spent(idx);
    }
    if (!buffer) return void settle(r); // the graphics context is gone, and this tile stays whole
    r.firsts = cut; r.runs = new Float32Array(cut.buffer);
    settle(r);
  }

  // spare: names of the pack's arrays that nobody reads afterwards. They are emptied once the card has them (spent.js).
  // shared: the facade parts read the pack too, and the last of the two empties it.
  // Reserve the page first, then rebase worker indices without exposing a partial range.
  function* prepare(name, mat, recv, cast, pack, vis, sliced, spare = null, shared = false) {
    const attrs = ATTRS.filter(a => pack[a[1]]), b = pack.bs;
    if (!b || attrs.some(a => !(pack[a[1]] instanceof Float32Array))) return null; // 예상 밖 형식 → 기존 개별 메시
    let src = pack.idx, cut = pack.cut || null, bands, rgb; // the builder may have cut it already (tile-ready.js)
    const flat = name === 'terrain' || name === 'plaza';
    // Metre surveys have square cuts. Pack them in slices
    // before reserving space. The source heights stay with the terrain.
    if (flat && cut && pack.bands && !shared && !pack.uv && !pack.detail &&
        !pack.idx.byteOffset && ['pos','norm','col','idx'].every(f => spare?.includes(f))) {
      // The helper has already built both distances. Only the pool may
      // draw from the longer view, with exactly one distance per patch.
      src = new Uint32Array(pack.idx.buffer);
      bands = pack.bands;
      rgb = pack.surveyRGB;
    } else if (flat && pack.meter?.length && !cut && !shared && !pack.packed && !pack.uv && !pack.detail &&
        !(pack.fullMeter && sliced && fast?.()) &&
        ['pos', 'norm', 'col', 'idx'].every(f => spare?.includes(f) && whole(pack[f]))) {
      rgb = yield* surveyColors(pack.col, sliced);
      try {
        if (rgb || !pack.fullMeter) ({ src, cut, bands } = yield* meterView(pack, sliced, !!rgb));
      } finally {
        if (!bands && rgb) spent(rgb);
      }
    }
    const key = name + recv + attrs.map(a => a[1]) + (rgb ? ':rgb' : '');
    let pool = pools.get(key), page, vs, is;
    if (!pool) pools.set(key, pool = { mat, recv, attrs, rgb: !!rgb, pages: [] });
    const nv = pack.pos.length / 3, ni = src.length, large = ni > RUN * 6;
    // Other tiles in a fast flight go up whole and are cut later.
    const wait = large && !cut && sliced && fast?.();
    if (large && !cut && !wait) {
      if (sliced) yield;
      [src, cut] = yield* runs(pack.pos, src, flat, sliced);
    }
    for (const p of pool.pages) {
      if (p.ranges.size >= MAXD) continue;
      // A small tile must not pin an entire empty survey page. Allow
      // up to 1 MiB of slack in each stream.
      if (flat && !p.ranges.size && largePage(p) &&
          ((p.vcap - nv) * p.stride > 1048576 || p.icap - ni > 262144)) continue;
      if ((vs = room(p, 'vcap', nv)) < 0) continue;
      if ((is = room(p, 'icap', ni)) >= 0) { page = p; break; }
    }
    if (!page) { // 페이지 = DC 1이라 크게(벽 2^20,도로,지형 2^19,그 외 2^17 정점, 큰 팩은 팩 크기). 휴대폰은 절반: 강남에서 쓰는 양(벽 38만 정점)이 한 페이지에 들어간다
      const v = Math.max((name === 'wall' ? 1 << 20 : name === 'road' || name === 'terrain' ? 1 << 19 : 1 << 17) >> SMALL, nv);
      const i = Math.max(v * 1.6 | 0, ni);
      page = makePage(pool, Math.max(v >> 3, nv), Math.max(i >> 3, ni), { vcap: v, icap: i });
      vs = is = 0;
    }
    vs = take(page, 'vcap', nv, vs);
    if (vs < 0) { if (rgb) spent(rgb); return null; }
    is = take(page, 'icap', ni, is);
    if (is < 0) { give(page.vf, vs, nv); if (rgb) spent(rgb); return null; }
    const r = { page, vs, nv, is, ni, cast, vis, box: pack.box, x: b[0], y: b[1], z: b[2], rad: b[3], bands, firsts: cut, runs: cut && new Float32Array(cut.buffer) };
    page.ranges.add(r);
    let indices = src, done = false;
    // Rebase only fresh output or a disposable worker array in place.
    // Preserve survey bands and local indices still needed for a later
    // split, facade details or queries on the road.
    const sorted = src !== pack.idx && !bands;
    const direct = sorted || (pack.packed && !wait && !shared && src === pack.idx &&
      spare?.includes('idx') && whole(src) && src.buffer instanceof ArrayBuffer);
    const pooled = !(src instanceof Uint32Array) || (!!vs && !direct);
    try {
      // In flight, check the deadline between page reservation, index
      // allocation and the first loop. A new buffer can take a slice.
      const urgent = sliced && pack.packed && ni > STEP && fast?.();
      if (urgent) yield;
      if (pooled) {
        const size = 4 * (ni <= 262144 ? 2 ** Math.ceil(Math.log2(Math.max(1, ni))) : ni);
        indices = new Uint32Array(indexBuffer(size), 0, ni);
        if (urgent) yield;
      }
      if (pooled || vs) {
        const step = sliced ? STEP * 3 : Math.max(1, ni);
        for (let j = 0; j < ni; j += step) {
          rebaseIndices(indices, src, vs, j, Math.min(ni, j + step));
          if (j + step < ni) yield;
        }
      }
      const norm = pack.norm && (pack.packed || (yield* packNormals(pack.norm, sliced)));
      pack.packed = null;
      const mine = f => !!spare?.includes(f) && whole(pack[f]) && !(wait && f === 'pos');
      r.q = attrs.map(([an, f]) => {
        const data = f === 'norm' ? norm : f === 'col' && rgb ? rgb : pack[f];
        return [an, vs * page.m.geometry.attributes[an].words * 4, data, false, data !== pack[f] || mine(f)];
      });
      if (rgb) spent(pack.col);
      if (wait) uncut.set(r, { pos: pack.pos, idx: src, flat, ours: ['pos', 'idx'].filter(f => spare?.includes(f) && whole(pack[f])).map(f => pack[f]) });
      const ours = !wait && (src !== pack.idx || mine('idx')); // the indices, sorted anew or as they came
      r.q.push([null, is * 4, indices, pooled, !pooled && ours]);
      if (shared && !wait) r.pack = pack;
      if (norm && mine('norm')) spent(pack.norm);
      if (pooled && ours) spent(src);
      if (sorted && mine('idx')) spent(pack.idx);
      pending.add(r);
      done = true;
      return r;
    } finally {
      if (!done) {
        if (rgb) spent(rgb);
        if (pooled && indices !== src) recycle(indices);
        if (sorted || (direct && !pooled && vs)) spent(src);
        free(r);
      }
    }
  }

  // Allocate the initial pages without rendering the city (or compiling a
  // dummy shader). Draws normally create these *after* scene.onBeforeRender.
  // Give these attributes Three's GLBufferAttribute fields in place.
  // Later pages keep the normal upload path.
  async function prime(renderer, camera, frame = requestAnimationFrame) {
    if (gl || !pending.size) return;
    gl = renderer.getContext();
    watch();
    if (gl.isContextLost()) return;
    const A = gl.ARRAY_BUFFER, E = gl.ELEMENT_ARRAY_BUFFER;
    const a = gl.getParameter(A + 2), e = gl.getParameter(E + 2);
    try {
      for (const pool of pools.values()) for (const { m } of pool.pages) {
        const g = m.geometry;
        for (const at of [...Object.values(g.attributes), g.index]) {
          const idx = at === g.index, buffer = gl.createBuffer();
          if (!buffer) return;
          gl.bindBuffer(idx ? E : A, buffer);
          at.onUploadCallback();
          own(at, buffer, idx);
        }
      }
    } finally {
      // The element binding belongs to the active VAO.
      gl.bindBuffer(A, a); gl.bindBuffer(E, e);
    }
    // No renderer frame counter advances during the fade. Give each of two
    // distinct RAFs its normal 6 MiB budget, then restore normal accounting.
    for (let i = 0; i < 2 && pending.size; i++) {
      await new Promise(frame);
      if (gl.isContextLost()) return;
      upF = -1;
      upload(renderer, camera);
    }
    upF = -1;
  }
  // A paused photo has no frame loop. Spend one frame's allowance, then let
  // the renderer allocate new buffer pages only if no queued range could move.
  function advance(renderer, camera) {
    if (!pending.size) return true;
    if (!gl) return false;
    upF = -1;
    upload(renderer, camera);
    return upB > 0;
  }
  return { ready: 1, prime, advance, prepare, stage, shown, free, recolor, sweep, pools, get pending() { return pending.size; } };
}
