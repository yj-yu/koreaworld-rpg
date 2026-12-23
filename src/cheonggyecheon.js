// [CGC] 청계천 복원 구간: 도로보다 약 5 m 낮은 석축 수로, 양쪽 벽 아래 산책로, 가운데 물길 (data/cheonggyecheon.json, scripts/build-cheonggyecheon.mjs)
// 지형은 수로 띠 안 삼각형을 빼고(streamer.js), 이 모듈이 벽,산책로,바닥,가장자리 포장과 수면을 3 km 구간 메시로 그린다(구간당 2 Draw Call, 시야 밖 컬링).
// heightAt은 띠 안에서 바닥 높이를 돌려주고, 차도가 건너는 다리 구간(cross)은 도로 높이 그대로 둔다.
import * as THREE from './three-ns.js';
import { restGeometry } from '../public/lib/geometry-rest.js';

const { floor: Mf, hypot: Mh, max: Mx, min: Mn, abs: Ma } = Math;
const BK = 25;
let D = null, B = null, bb = null, cs = null;

export const CHEONGGYE_URL = 'data/cheonggyecheon.json';
export const cgcReady = () => !!D;

export function setCheonggyeData(d) {
  if (!d?.s?.length) { D = B = bb = cs = null; return; }
  D = d; B = new Map(); cs = d.cross || [];
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  d.s.forEach(([x, z, l, r], i) => {
    const k = Mf(x / BK) * 65536 + Mf(z / BK); (B.get(k) || B.set(k, []).get(k)).push(i);
    const w = Mx(l, r) + 16; x0 = Mn(x0, x - w); x1 = Mx(x1, x + w); z0 = Mn(z0, z - w); z1 = Mx(z1, z + w);
  });
  bb = [x0, z0, x1, z1];
}
export const cgcBBox = () => bb;

const _q = { i: 0, t: 0, sd: 0, hw: 0, s: 0, top: 0 };
// 가장 가까운 중심선 구간에 투영: sd > 0 이면 진행 방향 왼쪽
function locate(x, z) {
  if (!D || !(x >= bb[0] && x <= bb[2] && z >= bb[1] && z <= bb[3])) return null;
  const S = D.s, cx = Mf(x / BK), cz = Mf(z / BK);
  let best = -1, bd = 1e18;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of B.get((cx + a) * 65536 + cz + b) || []) {
    const d = (S[i][0] - x) ** 2 + (S[i][1] - z) ** 2; if (d < bd) { bd = d; best = i; }
  }
  if (best < 0) return null;
  const i = best < S.length - 1 && (best === 0 || (S[best + 1][0] - x) ** 2 + (S[best + 1][1] - z) ** 2 < (S[best - 1][0] - x) ** 2 + (S[best - 1][1] - z) ** 2) ? best : best - 1;
  const A = S[i], C = S[i + 1], dx = C[0] - A[0], dz = C[1] - A[1], L = Mh(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const tr = ((x - A[0]) * ux + (z - A[1]) * uz) / L;
  if ((i === 0 && tr < 0) || (i === S.length - 2 && tr > 1)) return null; // 수로 머리(청계광장 폭포),끝 밖은 띠가 아니다
  const t = Mx(0, Mn(1, tr)), sd = (x - A[0]) * -uz + (z - A[1]) * ux;
  const lerp = k => A[k] + (C[k] - A[k]) * t;
  _q.i = i; _q.t = t; _q.sd = sd; _q.hw = sd > 0 ? lerp(2) : lerp(3); _q.s = (i + t) * D.step; _q.top = lerp(4);
  return _q;
}
// 중심선 진행 방향(빌드 스크립트용)
export function cgcDirAt(x, z) { const q = locate(x, z); if (!q) return null; const A = D.s[q.i], C = D.s[q.i + 1], L = Mh(C[0] - A[0], C[1] - A[1]) || 1; return [(C[0] - A[0]) / L, (C[1] - A[1]) / L]; }
const inCross = s => { for (const [a, b] of cs) { if (s < a) return false; if (s <= b) return true; } return false; };

// 수로 띠 안(벽 안쪽)인지: 지형 삼각형 제외와 소하천 수면 제외에 쓴다
export function inCgcBand(x, z, pad = 0) { const q = locate(x, z); return !!q && Ma(q.sd) < q.hw + pad; }

// 띠 안 바닥 높이(산책로 +0.4, 물길 +0.1), 띠 밖,다리 구간은 null
export function cgcFloorAt(x, z) {
  const q = locate(x, z); if (!q || Ma(q.sd) >= q.hw || inCross(q.s)) return null;
  return q.top - D.depth + (Ma(q.sd) > q.hw - D.walk ? .4 : .1);
}

const COL = { apron: [.3, .295, .28], wall: [.56, .54, .5], cap: [.66, .65, .62], walk: [.5, .48, .44], bed: [.1, .115, .11] };
export function buildCgcMeshes(parent, waterMat) {
  if (!D) return null;
  const S = D.s, N = S.length, SEG = 600, dep = D.depth, wk = D.walk, grp = new THREE.Group(); grp.name = 'cheonggyecheon';
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const nrm = i => { const a = S[Mx(0, i - 1)], b = S[Mn(N - 1, i + 1)], L = Mh(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
  for (let s0 = 0; s0 < N - 1; s0 += SEG) {
    const s1 = Mn(N - 1, s0 + SEG), pos = [], col = [], idx = [], wp = [], wi = [];
    // strip(f): f(i) -> [[off, y, color], [off, y, color]] (두 점, 왼쪽 + 방향 오프셋), 구간 i..i+1 사이 사각형
    const strip = f => {
      const o = pos.length / 3;
      for (let i = s0; i <= s1; i++) {
        const [nx, nz] = nrm(i), P = S[i], sh = .94 + ((i * 7919) % 13) / 13 * .1;
        for (const [off, y, c] of f(P)) { pos.push(P[0] + nx * off, y, P[1] + nz * off); col.push(c[0] * sh, c[1] * sh, c[2] * sh); }
      }
      for (let k = 0; k < s1 - s0; k++) { const a = o + k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    };
    for (const sg of [1, -1]) {
      const hw = P => sg > 0 ? P[2] : P[3], out = P => sg > 0 ? P[5] : P[6], fl = P => P[4] - dep;
      const two = (a, b) => sg > 0 ? [a, b] : [b, a]; // 감김 방향 맞춤: 바깥에서 안쪽으로
      strip(P => two([sg * (hw(P) + 15), out(P) - .03, COL.apron], [sg * hw(P), P[4] - .03, COL.apron]));       // 가장자리 포장(구멍 메움)
      strip(P => two([sg * (hw(P) + .5), P[4] + .25, COL.cap], [sg * hw(P), P[4] + .25, COL.cap]));             // 벽 위 갓돌
      strip(P => two([sg * (hw(P) + .5), P[4] - .05, COL.cap], [sg * (hw(P) + .5), P[4] + .25, COL.cap]));      // 갓돌 바깥 면
      strip(P => two([sg * hw(P), P[4] + .25, COL.wall], [sg * hw(P), fl(P) + .4, COL.wall]));                  // 석축 벽
      strip(P => two([sg * hw(P), fl(P) + .4, COL.walk], [sg * (hw(P) - wk), fl(P) + .4, COL.walk]));         // 산책로
      strip(P => two([sg * (hw(P) - wk), fl(P) + .4, COL.cap], [sg * (hw(P) - wk), fl(P) - .2, COL.cap]));     // 물가 턱
    }
    strip(P => [[P[2] - wk, P[4] - dep - .2, COL.bed], [-(P[3] - wk), P[4] - dep - .2, COL.bed]]);              // 물 바닥
    // 수면 (호수 셰이더)
    for (let i = s0; i <= s1; i++) { const [nx, nz] = nrm(i), P = S[i], y = P[4] - dep + .12; wp.push(P[0] + nx * (P[2] - wk), y, P[1] + nz * (P[2] - wk), P[0] - nx * (P[3] - wk), y, P[1] - nz * (P[3] - wk)); }
    for (let k = 0; k < s1 - s0; k++) { const a = k * 2; wi.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    g.computeVertexNormals(); g.computeBoundingSphere(); restGeometry(g); // 정적 메시, 업로드 뒤 CPU 사본은 페이지 밖에 둔다
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'cgc-stone'; m.userData.reach = 5000; grp.add(m);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setIndex(wi); wg.computeBoundingSphere(); restGeometry(wg);
    const w = new THREE.Mesh(wg, waterMat); w.renderOrder = 1; w.name = 'cgc-water'; w.userData.reach = 5000; grp.add(w);
  }
  parent.add(grp);
  let disposed = false;
  return { group: grp, dispose() { if (disposed) return; disposed = true; grp.removeFromParent(); grp.traverse(o => o.geometry?.dispose()); mat.dispose(); } };
}
