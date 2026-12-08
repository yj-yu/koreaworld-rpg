// [ARCH-3d] 청크 셸 멀티 드로우 풀: 청크마다 재질별로 따로 그리던 벽·디테일·유리·상가 띠·도로 메시를
// (재질, receiveShadow, 속성 구성)별 공유 버퍼 페이지에 복사하고, 페이지당 멀티 드로우 1회(WEBGL_multi_draw)로 그린다.
// 렌더러의 isBatchedMesh 경로를 항등 행렬 텍스처로 재사용 → 셰이더 결과는 개별 메시와 동일(batchingMatrix = I).
// 카메라(주·그림자)마다 청크 경계 구 절두체 컬링 + 그림자 패스엔 castShadow 범위만, 드로우 0이면 DC 없음.
// 근거리 디테일(det) 거리 컬링 등은 범위별 프록시 Object3D의 visible을 따른다.
// 메모리: 페이지 CPU 배열을 두지 않는다 — three가 작은 배열로 GL 버퍼를 만든 직후(onUploadCallback) 전체 용량으로 bufferData(크기)만 잡고,
// 청크 데이터는 COPY_WRITE_BUFFER 바인딩으로 bufferSubData(VAO 상태 무관) → 벽·디테일·유리 CPU 사본이 사라져 힙이 오히려 준다.
import * as THREE from './three-ns.js';
import { DataTexture, RGBAFormat, FloatType, RedIntegerFormat, UnsignedIntType } from 'three';

const ATTRS = [['position', 'pos', 3], ['surfaceDetail', 'detail', 1], ['normal', 'norm', 3], ['color', 'col', 3], ['uv', 'uv', 2]];
const MAXD = 4096, IDS = 64; // 페이지·패스당 최대 드로우(IDS² ≥ MAXD)
const PAGE_V = { wall: 1 << 20, road: 1 << 19 }; // 기본 페이지 정점 수(그 외 1<<17), 큰 팩은 팩 크기로 — 페이지 = DC 1이라 크게, 빈 페이지도 유지(재생성 업로드 방지)
const take = (free, n) => {
  for (let i = 0; i < free.length; i++) {
    const f = free[i];
    if (f[1] >= n) { const s = f[0]; f[0] += n; f[1] -= n; if (!f[1]) free.splice(i, 1); return s; }
  }
  return -1;
};
const give = (free, s, n) => {
  free.push([s, n]); free.sort((a, b) => a[0] - b[0]);
  for (let i = free.length - 1; i > 0; i--) if (free[i - 1][0] + free[i - 1][1] === free[i][0]) { free[i - 1][1] += free[i][1]; free.splice(i, 1); }
};

export function createShellPool(root, scene) {
  const group = new THREE.Group(), pools = new Map(), fr = new THREE.Frustum(), pm = new THREE.Matrix4();
  group.name = 'shell-pool';
  root.add(group);
  let MT, IT, gl = null;
  const sb = scene.onBeforeRender; // 그림자 패스가 버퍼를 만들기(onUploadCallback) 전에 GL 컨텍스트 확보
  scene.onBeforeRender = function (r, ...a) { gl ||= r.getContext(); return sb.call(this, r, ...a); };
  const flush = page => { // 버퍼 생성 후 대기 중 업로드 반영 → 범위 활성화
    if (!gl || page.buf.size < page.n || !page.q.length) return; // 속성 + 인덱스 버퍼가 모두 생성된 뒤
    const W = gl.COPY_WRITE_BUFFER;
    for (const [at, off, data] of page.q) { gl.bindBuffer(W, page.buf.get(at)); gl.bufferSubData(W, off, data); }
    gl.bindBuffer(W, null);
    for (const r of page.wait) r.ok = 1;
    page.q.length = page.wait.length = 0;
  };
  const list = (page, cam, shadow) => {
    flush(page);
    const m = page.m, S = m._multiDrawStarts, C = m._multiDrawCounts, P = fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes;
    let k = 0;
    for (const r of page.ranges) {
      if (!r.ok || (shadow && !r.cast) || !r.vis.visible || k === MAXD) continue;
      let j = 0;
      for (; j < 6; j++) { const n = P[j].normal; if (n.x * r.x + n.y * r.y + n.z * r.z + P[j].constant < -r.rad) break; }
      if (j === 6) { S[k] = r.is * 4; C[k++] = r.ni; }
    }
    m._multiDrawCount = k;
  };
  const makePage = (pool, vcap, icap) => {
    if (!MT) {
      const md = new Float32Array(64); md[0] = md[5] = md[10] = md[15] = 1; // 행렬 0 = 항등
      MT = new DataTexture(md, 4, 4, RGBAFormat, FloatType); MT.needsUpdate = true;
      IT = new DataTexture(new Uint32Array(IDS * IDS), IDS, IDS, RedIntegerFormat, UnsignedIntType); IT.needsUpdate = true;
    }
    const g = new THREE.BufferGeometry(), buf = new Map();
    const mk = (A, sz, n, el) => { // 작은 배열로 생성 → three가 버퍼를 만들고 바인딩한 직후 전체 용량으로 재할당
      const at = new THREE.BufferAttribute(new A(sz), sz);
      at.onUploadCallback = () => {
        const T = el ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER;
        buf.set(at, gl.getParameter(el ? gl.ELEMENT_ARRAY_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING));
        gl.bufferData(T, n * sz * 4, gl.STATIC_DRAW);
      };
      return at;
    };
    for (const [name, , sz] of pool.attrs) g.setAttribute(name, mk(Float32Array, sz, vcap));
    g.setIndex(mk(Uint32Array, 1, icap, 1));
    const m = new THREE.Mesh(g, pool.mat);
    Object.assign(m, {
      isBatchedMesh: true, frustumCulled: false, castShadow: true, receiveShadow: pool.recv, boundingSphere: new THREE.Sphere(new THREE.Vector3(), 1e6),
      _matricesTexture: MT, _indirectTexture: IT, _colorsTexture: null, _multiDrawStarts: new Int32Array(MAXD), _multiDrawCounts: new Int32Array(MAXD), _multiDrawCount: 0,
    });
    m.raycast = () => {};
    const page = { m, buf, n: pool.attrs.length + 1, q: [], wait: [], vf: [[0, vcap]], xf: [[0, icap]], ranges: new Set() };
    m.onBeforeRender = (r, s, cam) => list(page, cam, false);
    m.onBeforeShadow = (r, o, cam, sc) => list(page, sc, true);
    group.add(m); pool.pages.push(page);
    return page;
  };
  return {
    group,
    // pack(워커 산출: Float32 속성 + Uint32 idx + bs)을 풀에 복사 → 범위 핸들. vis: visible을 따를 프록시
    add(name, mat, recv, cast, pack, vis) {
      if (!pack.bs || ATTRS.some(a => pack[a[1]] && !(pack[a[1]] instanceof Float32Array))) return null; // 예상 밖 형식 → 기존 개별 메시
      const attrs = ATTRS.filter(a => pack[a[1]]), key = `${name}|${recv ? 1 : 0}|${attrs.map(a => a[1]).join()}`;
      let pool = pools.get(key);
      if (!pool) pools.set(key, pool = { mat, recv, attrs, pages: [] });
      const nv = pack.pos.length / 3, ni = pack.idx.length;
      let page = null, vs = -1, is = -1;
      for (const p of pool.pages) {
        if ((vs = take(p.vf, nv)) < 0) continue;
        if ((is = take(p.xf, ni)) >= 0) { page = p; break; }
        give(p.vf, vs, nv);
      }
      if (!page) {
        const v = Math.max(PAGE_V[name] || 1 << 17, nv);
        page = makePage(pool, v, Math.max(v * 1.6 | 0, ni));
        vs = take(page.vf, nv); is = take(page.xf, ni);
      }
      const G = page.m.geometry, src = pack.idx, I = new Uint32Array(ni);
      for (const [an, f, sz] of attrs) page.q.push([G.attributes[an], vs * sz * 4, pack[f]]);
      for (let j = 0; j < ni; j++) I[j] = src[j] + vs;
      page.q.push([G.index, is * 4, I]);
      const b = pack.bs;
      const r = { page, vs, nv, is, ni, cast, vis, ok: 0, x: b[0], y: b[1], z: b[2], rad: b[3] };
      page.ranges.add(r); page.wait.push(r);
      return r;
    },
    free(r) {
      if (!r.page.ranges.delete(r)) return;
      give(r.page.vf, r.vs, r.nv); give(r.page.xf, r.is, r.ni);
    },
    stats() {
      let pages = 0, ranges = 0;
      for (const p of pools.values()) { pages += p.pages.length; for (const g of p.pages) ranges += g.ranges.size; }
      return { pools: pools.size, pages, ranges };
    },
  };
}
