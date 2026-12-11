// 청크 셸 멀티 드로우 풀: 청크마다 재질별로 따로 그리던 벽,디테일,유리,상가 띠,도로 메시를
// (재질, receiveShadow, 속성 구성)별 공유 버퍼 페이지에 복사하고, 페이지당 멀티 드로우 1회(WEBGL_multi_draw)로 그린다.
// 렌더러의 isBatchedMesh 경로를 항등 행렬 텍스처로 재사용 → 셰이더 결과는 개별 메시와 동일(batchingMatrix = I).
// 카메라(주,그림자)마다 청크 경계 구 절두체 컬링 + 그림자 패스엔 castShadow 범위만, 드로우 0이면 DC 없음.
// 근거리 디테일(det) 거리 컬링 등은 범위별 프록시 Object3D의 visible을 따른다.
// 메모리: 페이지 CPU 배열을 두지 않는다, three가 작은 배열로 GL 버퍼를 만든 직후(onUploadCallback) 전체 용량으로 bufferData(크기)만 잡고,
// 청크 데이터는 COPY_WRITE_BUFFER 바인딩으로 bufferSubData(VAO 상태 무관) → 벽,디테일,유리 CPU 사본이 사라져 힙이 오히려 준다.
// [ARCH-3d JS 감량] tex*planes*inSphere*fr은 arch-instancing(지연 청크)과 공유.
import * as THREE from './three-ns.js';
import { DataTexture } from 'three';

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
// 첫 맞춤 빈 구간 할당/반납(인접 구간 병합)
const take = (F, n) => {
  for (let i = 0; i < F.length; i++) {
    const f = F[i];
    if (f[1] >= n) { const s = f[0]; f[0] += n; if (!(f[1] -= n)) F.splice(i, 1); return s; }
  }
  return -1;
};
const give = (F, s, n) => {
  F.push([s, n]); F.sort((a, b) => a[0] - b[0]);
  for (let i = F.length; --i;) if (F[i - 1][0] + F[i - 1][1] === F[i][0]) F[i - 1][1] += F.splice(i, 1)[0][1];
};

export function createShellPool(root, scene) {
  const pools = new Map(), I4 = new THREE.Matrix4(), indexBuffers = new Map();
  let MT, IT, gl, upF = -1, upB = 0;
  const UPB = 6 << 20;
  const recycle = a => {
    if (a.buffer.byteLength <= 262144) indexBuffers.set(a.buffer.byteLength, a.buffer);
  };
  const sb = scene.onBeforeRender; // 그림자 패스가 버퍼를 만들기(onUploadCallback) 전에 GL 컨텍스트 확보
  scene.onBeforeRender = function (r, ...a) { gl ||= r.getContext(); return sb.call(this, r, ...a); };
  const list = (rr, page, cam, shadow) => {
    const m = page.m, S = m._multiDrawStarts, C = m._multiDrawCounts, P = planes(cam, I4), W = gl.COPY_WRITE_BUFFER;
    if (page.buf.size === page.n && page.q.length) { // 속성 + 인덱스 버퍼가 모두 생성된 뒤 대기 중 업로드 반영 → 범위 활성화(인덱스 항목이 범위의 마지막)
      // 한 프레임 업로드 상한(UPB): 빠른 비행 중 청크가 몰려 오면 한 프레임에 20 MB 넘게 올라가 GPU 프레임이 20 ms를 넘던 문제(노트북 RTX 4060 측정).
      // 순서대로 상한까지만 올리고 나머지는 다음 프레임으로, 범위는 인덱스(마지막 항목)가 올라간 뒤에만 켜지므로 반쯤 그려지는 일은 없다.
      // (a renderer without info.render.frame, as the node test renderers: every call is a new frame, NaN never equals upF)
      const f = rr.info?.render?.frame ?? NaN; if (f !== upF) upF = f, upB = 0;
      let i = 0;
      for (; i < page.q.length && upB < UPB; i++) {
        const [at, off, data, r, rebased] = page.q[i];
        if (!r.dead) {
          gl.bindBuffer(W, page.buf.get(at)); gl.bufferSubData(W, off, data); upB += data.byteLength;
          if (at === m.geometry.index) r.ok = 1;
        }
        if (rebased) recycle(data);
      }
      gl.bindBuffer(W, null);
      page.q.splice(0, i);
    }
    let k = 0;
    for (const r of page.ranges) if (r.ok && (!shadow || r.cast) && r.vis.visible && k < MAXD && inSphere(P, r.x, r.y, r.z, r.rad)) { S[k] = r.is * 4; C[k++] = r.ni; }
    m._multiDrawCount = k;
  };
  const makePage = (pool, vcap, icap) => {
    if (!MT) { (MT = tex(1, 4)).image.data.fill(0).set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); IT = tex(MAXD, 1, 1); } // 행렬 0 = 항등, ID 전부 0
    const g = new THREE.BufferGeometry(), buf = new Map();
    const mk = (A, sz, n, el) => { // 작은 배열로 생성 → three가 버퍼를 만들고 바인딩한 직후 전체 용량으로 재할당
      const at = new THREE.BufferAttribute(new A(sz), sz), T = el ? 34963 : 34962; // ELEMENT_ARRAY_BUFFER : ARRAY_BUFFER
      at.onUploadCallback = () => { buf.set(at, gl.getParameter(T + 2)); gl.bufferData(T, n * sz * 4, 35044); }; // *_BINDING, STATIC_DRAW
      return at;
    };
    for (const [name, , sz] of pool.attrs) g.setAttribute(name, mk(Float32Array, sz, vcap));
    g.setIndex(mk(Uint32Array, 1, icap, 1));
    const m = new THREE.Mesh(g, pool.mat), page = { m, buf, n: pool.attrs.length + 1, q: [], vf: [[0, vcap]], xf: [[0, icap]], ranges: new Set() };
    Object.assign(m, {
      isBatchedMesh: true, frustumCulled: false, castShadow: true, receiveShadow: pool.recv, renderOrder: pool.mat.userData.ro | 0, boundingSphere: new THREE.Sphere(new THREE.Vector3(), 1e6),
      _matricesTexture: MT, _indirectTexture: IT, _colorsTexture: null, _multiDrawStarts: new Int32Array(MAXD), _multiDrawCounts: new Int32Array(MAXD), _multiDrawCount: 0,
      raycast() {}, onBeforeRender: (r, s, cam) => list(r, page, cam), onBeforeShadow: (r, o, cam, sc) => list(r, page, sc, 1),
    });
    root.add(m); pool.pages.push(page);
    return page;
  };
  function free(r) {
    if (r.page.ranges.delete(r)) {
      r.dead = true;
      give(r.page.vf, r.vs, r.nv); give(r.page.xf, r.is, r.ni);
    }
  }

  // Reserve the page first, then rebase worker indices without exposing a partial range.
  function* prepare(name, mat, recv, cast, pack, vis, sliced) {
    const attrs = ATTRS.filter(a => pack[a[1]]), b = pack.bs;
    if (!b || attrs.some(a => !(pack[a[1]] instanceof Float32Array))) return null; // 예상 밖 형식 → 기존 개별 메시
    const key = name + recv + attrs.map(a => a[1]);
    let pool = pools.get(key), page, vs, is;
    if (!pool) pools.set(key, pool = { mat, recv, attrs, pages: [] });
    const nv = pack.pos.length / 3, src = pack.idx, ni = src.length;
    for (const p of pool.pages) {
      if ((vs = take(p.vf, nv)) < 0) continue;
      if ((is = take(p.xf, ni)) >= 0) { page = p; break; }
      give(p.vf, vs, nv);
    }
    if (!page) { // 페이지 = DC 1이라 크게(벽 2^20,도로,지형 2^19,그 외 2^17 정점, 큰 팩은 팩 크기), 빈 페이지도 유지(재생성 업로드 방지)
      const v = Math.max(name === 'wall' ? 1 << 20 : name === 'road' || name === 'terrain' ? 1 << 19 : 1 << 17, nv);
      page = makePage(pool, v, Math.max(v * 1.6 | 0, ni));
      vs = take(page.vf, nv); is = take(page.xf, ni);
    }
    const G = page.m.geometry, r = { page, vs, nv, is, ni, cast, vis, x: b[0], y: b[1], z: b[2], rad: b[3] };
    page.ranges.add(r);
    let indices = src, done = false;
    const rebase = !!vs || !(src instanceof Uint32Array);
    try {
      if (rebase) {
        const size = 4 * (ni <= 65536 ? 2 ** Math.ceil(Math.log2(Math.max(1, ni))) : ni);
        const buffer = indexBuffers.get(size) || new ArrayBuffer(size);
        indexBuffers.delete(size);
        indices = new Uint32Array(buffer, 0, ni);
        const step = sliced ? 16384 : Math.max(1, ni);
        for (let j = 0; j < ni;) {
          const stop = Math.min(ni, j + step);
          for (; j < stop; j++) indices[j] = src[j] + vs;
          if (j < ni) yield;
        }
      }
      for (const [an, f, sz] of attrs) page.q.push([G.attributes[an], vs * sz * 4, pack[f], r]);
      page.q.push([G.index, is * 4, indices, r, rebase]);
      done = true;
      return r;
    } finally {
      if (!done) {
        if (indices !== src) recycle(indices);
        free(r);
      }
    }
  }
  return { prepare, free };
}
