// Web Worker: 500m 바이너리 청크 & 1000m 타일형 DEM 오프스레드 지오메트리 빌더 (Zero-copy Transferable · 무의존 경량 코어)
import earcut from './earcut.js';
import {
  CHUNK_SIZE, TERRAIN_TILE_SIZE, decodeChunk, decodeTerrainTile,
  BFLAG_FILL, BFLAG_GLASS, RFLAG_BRIDGE, RFLAG_ONEWAY, RFLAG_BUSLANE,
  FACADE_PILOTI, FACADE_GABLE, FACADE_HIP,
  unpackRoofIndex, COVER_COL, groundMottle, rnd, procGlass, // [BLDG-C21b] rnd·procGlass는 chunk-format 공용(HLOD 후처리와 같은 판정) · [BLDG-A5bv] 병합: ROOF_PALETTE는 main JS-DIET-W대로 init 메시지로
} from './chunk-format.js';
import { windowBuildingSeed, windowUvOffset } from './night-windows.js';
const { min, max, hypot, round, abs, floor: fl, ceil, sin: Msin, cos: Mcos } = Math; // [BLDG-A36b] sin·cos 추가(같은 내장 함수) // [BLDG-A5be] Math 별칭(출력 동일, gzip 절감 — floor는 지역 변수 floor와 겹쳐 fl 사용). 이 파일에서 min·max·hypot·round·abs·fl·ceil을 지역 이름으로 쓰지 말 것
// [JS-DIET-W] 옥상 팔레트는 chunk-format.js 단일 출처를 메인이 init 메시지로 전달 (워커 번들 중복 제거)
let ROOF_PALETTE = [];
let BLDG_COL = [];
let G = null;
let OV = null;
let activeTiles = [];
let hanBR = [];

function bboxTouchesHanBridges(x0, z0, x1, z1) {
  for (const b of hanBR) if (!(x1 < b.x0 || x0 > b.x1b || z1 < b.z0 || z0 > b.z1b)) return true;
  return false;
}
function hitHan(x, z, water, tol) {
  for (const b of hanBR) {
    if (x < b.x0 || x > b.x1b || z < b.z0 || z > b.z1b) continue;
    const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz;
    if (s >= (water ? b.sw0 - 5 : b.s0) && s <= (water ? b.sw1 + 5 : b.s1) && abs(px * b.nx + pz * b.nz) <= b.w * 0.5 + tol) return true;
  }
  return false;
}
const inHanWater = (x, z) => hitHan(x, z, 1, 80);
function splitPolylineOutsideHanWater(pts, step = 8) {
  const runs = []; let run = [];
  const push = (x, z) => { if (inHanWater(x, z)) { if (run.length > 1) runs.push(run); run = []; } else run.push([x, z]); };
  push(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], m = max(1, ceil(hypot(bx - ax, bz - az) / step));
    for (let k = 1; k <= m; k++) push(ax + (bx - ax) * k / m, az + (bz - az) * k / m);
  }
  if (run.length > 1) runs.push(run);
  return runs;
}

function triH(H, n, fx, fz) {
  const i = fl(fx), j = fl(fz), u = fx - i, v = fz - j;
  const ha = H[j * n + i], hb = H[j * n + i + 1], hc = H[(j + 1) * n + i], hd = H[(j + 1) * n + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
}

function heightAt(x, z) {
  for (let k = 0; k < activeTiles.length; k++) {
    const t = activeTiles[k];
    const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell;
    if (fx >= 0 && fz >= 0 && fx <= t.n - 1.0001 && fz <= t.n - 1.0001) return triH(t.heights, t.n, fx, fz);
  }
  if (!OV) return 0;
  return triH(OV.heights, OV.nx, min(max((x - OV.x0) / OV.cell, 0), OV.nx - 1.0001), min(max((z - OV.z0) / OV.cell, 0), OV.nz - 1.0001));
}

function coverAt(x, z) {
  for (let k = 0; k <= activeTiles.length; k++) {
    const t = k < activeTiles.length ? activeTiles[k] : OV;
    if (!t) continue;
    const i = round((x - t.x0) / t.cell), j = round((z - t.z0) / t.cell), nx = t.n || t.nx, nz = t.n || t.nz;
    if (i >= 0 && j >= 0 && i < nx && j < nz) return t.cover[j * nx + i];
  }
  return 0;
}



const _gc = [0, 0, 0]; // [BLDG-A5bv] 병합: main 지형 코드가 씀(통합본이 지운 것 되살림 — A5aq 보정 2)

function buildTerrainTileMesh(demBuf) {
  const { tx, tz, cell, n, halo, heights: H, cover: CV } = decodeTerrainTile(demBuf);
  const steps = round(TERRAIN_TILE_SIZE / cell), baseX = tx * TERRAIN_TILE_SIZE, baseZ = tz * TERRAIN_TILE_SIZE;
  const gCell = G?.cell || 10;
  const iMin = max(0, round(((G ? G.x0 : baseX) - baseX) / cell));
  const iMax = min(steps, round(((G ? G.x0 + (G.nx - 1) * gCell : baseX + TERRAIN_TILE_SIZE) - baseX) / cell));
  const jMin = max(0, round(((G ? G.z0 : baseZ) - baseZ) / cell));
  const jMax = min(steps, round(((G ? G.z0 + (G.nz - 1) * gCell : baseZ + TERRAIN_TILE_SIZE) - baseZ) / cell));
  if (iMax <= iMin || jMax <= jMin) return { result: { tx, tz, empty: true }, transfers: [] };
  const w = iMax - iMin, h = jMax - jMin, v3 = (w + 1) * (h + 1) * 3;
  const pos = new Float32Array(v3), norm = new Float32Array(v3), col = new Float32Array(v3);
  let k = 0;
  for (let j = jMin; j <= jMax; j++) {
    const lj = j + halo, z = baseZ + j * cell, gj = round(z / cell);
    for (let i = iMin; i <= iMax; i++, k += 3) {
      const li = i + halo, x = baseX + i * cell, q = lj * n + li, y = H[q];
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
      const ddx = (H[lj * n + min(n - 1, li + 1)] - H[lj * n + max(0, li - 1)]) / (2 * cell);
      const ddz = (H[min(n - 1, lj + 1) * n + li] - H[max(0, lj - 1) * n + li]) / (2 * cell);
      const inv = 1 / hypot(-ddx, 1, -ddz);
      norm[k] = -ddx * inv; norm[k + 1] = inv; norm[k + 2] = -ddz * inv;
      const cv = CV[q], c = COVER_COL[cv] || COVER_COL[0];
      const rock = cv === 1 ? max(0, min(1, (hypot(ddx, ddz) - 0.55) * 2.2 + (y - 450) / 300)) : 0;
      const jit = 0.92 + rnd(round(x / cell), gj) * 0.16;
      _gc[0] = c[0]; _gc[1] = c[1]; _gc[2] = c[2];
      groundMottle(cv, x, z, _gc);
      for (let m = 0; m < 3; m++) col[k + m] = (_gc[m] * (1 - rock) + 0.58 * rock) * jit;
    }
  }
  const idx = new Uint16Array(w * h * 6);
  let p = 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const a = j * (w + 1) + i, c = a + w + 1;
    idx[p++] = a; idx[p++] = c; idx[p++] = a + 1;
    idx[p++] = a + 1; idx[p++] = c; idx[p++] = c + 1;
  }
  return { result: { tx, tz, empty: false, pos, norm, col, idx, bs: computePosBoundingSphere(pos) }, transfers: [pos.buffer, norm.buffer, col.buffer, idx.buffer] };
}

function computePosBoundingSphere(pos) {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let k = 0; k < pos.length; k += 3) {
    x0 = min(x0, pos[k]); x1 = max(x1, pos[k]);
    y0 = min(y0, pos[k + 1]); y1 = max(y1, pos[k + 1]);
    z0 = min(z0, pos[k + 2]); z1 = max(z1, pos[k + 2]);
  }
  if (x0 > x1) return [0, 0, 0, 0];
  const cx = (x0 + x1) * 0.5, cy = (y0 + y1) * 0.5, cz = (z0 + z1) * 0.5;
  let r2 = 0;
  for (let k = 0; k < pos.length; k += 3) r2 = max(r2, (pos[k] - cx) ** 2 + (pos[k + 1] - cy) ** 2 + (pos[k + 2] - cz) ** 2);
  return [cx, cy, cz, Math.sqrt(r2)];
}

class GeoBuf {
  constructor(d) { this.p = []; this.n = []; this.c = []; this.uv = []; this.i = []; this.detail = d === undefined ? null : []; this.d = d; }
  v(x, y, z, nx, ny, nz, r, g, b, u, w, d = this.d) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(r, g, b); this.uv.push(u, w);
    this.detail?.push(d);
    return (this.p.length / 3) - 1;
  }
  tri(a, b, c, nx, ny, nz) {
    const P = this.p, ax = P[b * 3] - P[a * 3], ay = P[b * 3 + 1] - P[a * 3 + 1], az = P[b * 3 + 2] - P[a * 3 + 2];
    const bx = P[c * 3] - P[a * 3], by = P[c * 3 + 1] - P[a * 3 + 1], bz = P[c * 3 + 2] - P[a * 3 + 2];
    if ((ay * bz - az * by) * nx + (az * bx - ax * bz) * ny + (ax * by - ay * bx) * nz < 0) this.i.push(a, c, b); else this.i.push(a, b, c);
  }
  pack(transfers) {
    if (!this.i.length) return null;
    const mk = (v, T = Float32Array) => { const a = new T(v); transfers.push(a.buffer); return a; };
    const pos = mk(this.p);
    return { pos, norm: mk(this.n), col: mk(this.c), uv: mk(this.uv), idx: mk(this.i, Uint32Array), bs: computePosBoundingSphere(pos), detail: this.detail && mk(this.detail) };
  }
}

const lin = c => c.map(v => v ** 2.2);
const GLASS = [[0.62, 0.74, 0.86], [0.55, 0.70, 0.74], [0.50, 0.54, 0.60], [0.78, 0.82, 0.86], [0.42, 0.56, 0.72]];
const SIGN = [[0.85, 0.18, 0.16], [0.16, 0.38, 0.78], [0.12, 0.58, 0.32], [0.95, 0.72, 0.10], [0.95, 0.93, 0.86], [0.92, 0.92, 0.92], [0.32, 0.33, 0.36]]; // [B27] 주황 → 아이보리·보라 → 짙은 회색(상수만, 절차적 추정): 서울 간판·창 시트는 흰·아이보리·짙은 바탕이 많음 — 중성색 1/7 → 3/7, 붉은 계열 2/7 → 1/7(띠·창 시트·돌출 간판이 같은 색을 써 건물 하나가 한 원색으로 덮이던 인상 완화)
// [BLDG-A23] 1층 상가 띠 높이 SHOP_H = 4.2m — 아래 사용처에 숫자로 직접(출력 동일, 바이트 절감)
const WALL = {
  0: [[0.84, 0.82, 0.78], [0.76, 0.72, 0.66], [0.88, 0.86, 0.82]],
  1: [[0.94, 0.93, 0.89], [0.90, 0.89, 0.86], [0.91, 0.88, 0.82], [0.86, 0.88, 0.90]],
  2: [[0.66, 0.40, 0.31], [0.79, 0.60, 0.48], [0.84, 0.78, 0.69], [0.89, 0.86, 0.80], [0.68, 0.54, 0.47], [0.91, 0.89, 0.83], [0.56, 0.30, 0.24], [0.62, 0.4, 0.33], [0.68, 0.50, 0.38]], // [T53] 적갈 벽돌 톤 비중 상향(절차적 추정색) · [BLDG-C17] 육안 추정(실측 아님): 0 연적벽돌이 햇빛에서 분홍 스투코로 보여 적갈로, 중복이던 6·8을 짙은 적벽돌·황갈 벽돌로(0.74·0.58·0.38은 햇빛에서 겨자색이라 낮춤), 5 황갈→미색 드라이비트 — 적벽돌 33 · 갈색 22 · 황토 11 · 베이지 11 · 미색 22% · [BLDG-C74] 5 = 0.91·0.89·0.83: main 외벽 셰이더가 정점색 (R−B)/(R+G+B)(선형)로 입면 아키타입을 고름 — 0.91·0.88·0.80(0.092)은 띠창 패널(2)로 빠져 미색 회벽 대신 회청 띠창이 됨 → 회벽·뚫린창(1, 0.048~0.088) 한가운데 0.066으로(절차적 추정색)
  3: [[0.74, 0.78, 0.82], [0.84, 0.84, 0.84], [0.66, 0.72, 0.78], [0.88, 0.84, 0.77]],
  4: [[0.72, 0.52, 0.44], [0.82, 0.80, 0.76], [0.76, 0.72, 0.66]],
  5: [[0.88, 0.86, 0.82], [0.74, 0.53, 0.44]],
  6: [[0.70, 0.74, 0.78], [0.78, 0.76, 0.70]],
  7: [[0.86, 0.84, 0.80], [0.78, 0.80, 0.82]],
};
const ROOF = [[0.52, 0.52, 0.52], [0.36, 0.52, 0.42], [0.42, 0.58, 0.48], [0.60, 0.58, 0.55]];
const ROAD_COL = [[0.36, 0.37, 0.39], [0.38, 0.39, 0.41], [0.40, 0.41, 0.43], [0.43, 0.44, 0.46], [0.48, 0.48, 0.49], [0.52, 0.51, 0.50], [0.62, 0.58, 0.54], [0.55, 0.45, 0.33], [0.22, 0.38, 0.48]];
const ROAD_Y = [0.115, 0.110, 0.105, 0.100, 0.095, 0.090, 0.075, 0.065, 0.060];
const SIDE = lin([0.66, 0.63, 0.60]);
const CURB = lin([0.74, 0.73, 0.70]);
const CONC = lin([0.58, 0.58, 0.56]);
const BARR = lin([0.58, 0.70, 0.78]);
const TURF = lin([0.23, 0.40, 0.19]);

// [JS-DIET-W] 랜드마크·광장·캠퍼스 수목 제외 원은 메인이 1회 로드·변환해 init으로 전달(중복 fetch 제거)
let LM_TREE_CLEAR = [];

const inLandmarkPlaza = (x, z) => LM_TREE_CLEAR.some(c => (x - c[0]) * (x - c[0]) + (z - c[1]) * (z - c[1]) < c[2]);

// [T47] 단색 세로 사각면: (xa,za)→(xb,zb) 변을 y0~y1로 세움, 무창 텍셀(0.06). d 생략 시 버퍼 기본 detail
// [BLDG-A5] 무창(0.06) 단색 다각면(3·4점 [x,y,z]) 공용: 정점 순서대로 만들고 (0,1,2)(0,2,3) 삼각형
function quad(B, V, nx, ny, nz, r, g, b, d) {
  const I = V.map(([x, y, z, u = 0.06, w = 0.06]) => B.v(x, y, z, nx, ny, nz, r, g, b, u, w, d)); // [BLDG-A5b] uv 생략 시 무창 텍셀
  B.tri(I[0], I[1], I[2], nx, ny, nz);
  if (V[3]) B.tri(I[0], I[2], I[3], nx, ny, nz); // [BLDG-A5bn] 4점 여부는 입력 V로(있으면 배열 — I[3] !== undefined와 같은 참거짓, −4B)
}
function wq(B, xa, za, xb, zb, y0, y1, nx, nz, r, g, b, d, u1 = 0.06, v0 = 0.06, v1 = v0, u0 = 0.06) { // [T57] 선택 UV(u0..u1 × v0..v1)
  const a = B.v(xa, y0, za, nx, 0, nz, r, g, b, u0, v0, d), c = B.v(xb, y0, zb, nx, 0, nz, r, g, b, u1, v0, d);
  const e = B.v(xb, y1, zb, nx, 0, nz, r, g, b, u1, v1, d), f = B.v(xa, y1, za, nx, 0, nz, r, g, b, u0, v1, d);
  B.tri(a, c, e, nx, 0, nz); B.tri(a, e, f, nx, 0, nz);
}

// (ux,uz): 폭 w 방향 단위 벡터(기본 x축). d는 그에 수직(v=(-uz,ux)) 방향 — [T40] 회전 옥탑·[M5B-2] 교각 공용
function box(B, cx, y, cz, w, h, d, c, ux = 1, uz = 0, det) {
  const vx = -uz, vz = ux, hw = w / 2, hd = d / 2, y1 = y + h;
  const X = (a, b) => cx + a * ux + b * vx, Z = (a, b) => cz + a * uz + b * vz;
  const F = [[-hw, hd, hw, hd, vx, vz], [hw, hd, hw, -hd, ux, uz], [hw, -hd, -hw, -hd, -vx, -vz], [-hw, -hd, -hw, hd, -ux, -uz]];
  for (const [la, lb, ma, mb, nx, nz] of F) {
    wq(B, X(la, lb), Z(la, lb), X(ma, mb), Z(ma, mb), y, y1, nx, nz, ...c, det); // [BLDG-C76] 출력 동일 축약: c[0..2] → ...c(c는 색 3원소 — 아래 cap도 같은 전제로 펼침)
  }
  const cap = (cy, ny, f) => quad(B, [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([a, b]) => [X(a, b), cy, Z(a, b)]), 0, ny, 0, ...c.map(v => v * f), det); // [BLDG-A9b] main M5B-2 밑면 + 통합본 quad
  cap(y1, 1, 0.8);
  if (det < 0) cap(y, -1, 0.56);
}


// [BLDG-C] 옥상 난간(파라펫, 절차적 추정): 외벽 변 하나에 높이 1m·두께 0.15m 낮은 벽 — 바깥면(외벽 연장)·안쪽면 (변마다 독립 오프셋, 볼록 모서리는 겹쳐 닫힘)
// 충돌: 변마다 얇은 띠(top=옥상+1, bx/bz=소속 건물 식별)를 넣어 옥상 보행자가 테두리에서 막힘. 착지(roofAt step 0.6)는 띠를 옥상으로 고르지 않음
// [BLDG-C3] 측면 외부 계단은 제거(리뷰 important 3: 차도·이웃 건물 침범 → 검사 코드 대비 worker 15KB 가드 여유 부족, 거리에서 잘 안 보여 우선순위 최하)
// [BLDG-C7] 본체는 지연 배치(DQ) 클로저 안으로 옮김(인자 목록 바이트 절감) — 아래 외벽 변 루프의 [BLDG-C] 줄 참고

// [T33] 점 (x,z)가 다각형 안이고 모든 변에서 m 이상 떨어져 있는지
function insideWithMargin(P, n, x, z, m) {
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    if (segDist(x, z, xi, zi, xj, zj) < m) return false;
  }
  return inside; // [BLDG-A5bv] 병합: main 형태(main은 pointInPoly = insideWithMargin(…, 0) — 통합본 꼬리 pointInPoly 호출은 무한 재귀, A5aq 보정 1)
}

// [BLDG-A5] 25m 격자 색인 공용(도로 선분·건물 풋프린트): add(bbox, item) 후 at(x,z) → 그 칸 항목 배열(삽입 순)
function grid25() {
  const m = {}, K = (x, z) => fl(x / 25) * 100003 + fl(z / 25); // [BLDG-A5d] 일반 객체(정수 키 조회만, 순회 없음)
  return {
    add(x0, z0, x1, z1, o) {
      for (let i = fl(x0 / 25); i <= fl(x1 / 25); i++)
        for (let j = fl(z0 / 25); j <= fl(z1 / 25); j++) (m[i * 100003 + j] ||= []).push(o);
    },
    at: (x, z) => m[K(x, z)] || [],
  };
}

let _st = 0;
function segDist(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? max(0, min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
  _st = t;
  return hypot(x - ax - t * dx, z - az - t * dz);
}

const yAt = (Y, i, x, z) => Array.isArray(Y) ? Y[i] : heightAt(x, z) + Y; // [BLDG-A36b] 배열 높이 y[i] / 스칼라는 지면 + y — ribbon·extrude 공용(같은 식, X24 5위)
const gKey = (x, z, s) => fl(x / s) * 100003 + fl(z / s);
function addGrid(g, s, ax, az, bx, bz, pad, item) {
  for (let gi = fl((min(ax, bx) - pad) / s); gi <= fl((max(ax, bx) + pad) / s); gi++)
    for (let gj = fl((min(az, bz) - pad) / s); gj <= fl((max(az, bz) + pad) / s); gj++) {
      const k = gi * 100003 + gj;
      (g.get(k) || g.set(k, []).get(k)).push(item);
    }
}

const sl = (P, i) => hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); // [BLDG-A5g] 폴리라인 i번째 선분 길이(도로 리본·단면·고가 공용)
function segN(P, i) {
  const a = P[i ? i - 1 : 0], b = P[i + 1 < P.length ? i + 1 : i];
  const dx = b[0] - a[0], dz = b[1] - a[1], L = hypot(dx, dz) || 1;
  return [-dz / L, dx / L];
}

function ribbon(B, P, w, dy, col, off, uvS = 0, det = 0, loc = false, jFn = null) {
  const hw = w * 0.5, arrY = Array.isArray(dy);
  const cols = arrY ? 1 : (w > 16 ? 4 : w > 7 ? 2 : 1);
  let prev = -1, arc = 0;
  for (let i = 0; i < P.length; i++) {
    if (i) arc += sl(P, i);
    const [nx, nz] = segN(P, i), px = P[i][0], pz = P[i][1];
    const row0 = B.p.length / 3; // [BLDG-A36] 행 첫 정점 번호(B.v가 정점 하나씩 붙임, X24 6위)
    for (let k = 0; k <= cols; k++) {
      const frac = 1 - 2 * k / cols, d = off + hw * frac;
      const vx = px + nx * d, vz = pz + nz * d;
      const gV = jFn ? jFn(vx, vz, i) : (det >= 10 ? 1 : col[1]);
      const u = loc ? (det === 1 ? (1 + frac * (uvS > 0 ? 1 : -1)) * hw : hw * frac * uvS) : (uvS ? vx * uvS : 0.06);
      const v = loc ? arc * abs(uvS) : (uvS ? vz * uvS : 0.06);
      B.v(vx, yAt(dy, i, vx, vz), vz, 0, 1, 0, col[0], gV, col[2], u, v, det);
    }
    if (prev >= 0) for (let k = 0; k < cols; k++) {
      const a = prev + k, b = a + 1, c = row0 + k, d2 = c + 1;
      B.tri(a, b, c, 0, 1, 0); B.tri(b, d2, c, 0, 1, 0);
    }
    prev = row0;
  }
}

// [BLDG-A5b] 다각형 P 꼭짓점을 높이 y 수평 정점(법선 ±y, 무창 텍셀)으로 추가하고 첫 정점 번호 반환 — 지붕·캐노피 판 공용
function cap(B, P, y, ny, c, d) {
  const o = B.p.length / 3;
  for (let i = 0; i < P.length >> 1; i++) B.v(P[i * 2], y, P[i * 2 + 1], 0, ny, 0, ...c, 0.06, 0.06, d);
  return o;
}

function extrude(B, P, ys, prof, col, det = -1) {
  for (let e = 0; e + 1 < prof.length; e++) {
    const [oa, ya] = prof[e], [ob, yb] = prof[e + 1];
    const dO = ob - oa, dY = yb - ya, pl = hypot(dO, dY) || 1, no = -dY / pl, ny = dO / pl;
    let prev = -1, arc = 0;
    for (let i = 0; i < P.length; i++) {
      if (i) arc += sl(P, i);
      const [nx, nz] = segN(P, i), px = P[i][0], pz = P[i][1];
      const fnx = nx * no, fnz = nz * no, sh = 0.72 + 0.16 * ny + 0.10 * abs(fnx);
      const V = (o, y, u) => { const x = px + nx * o, z = pz + nz * o; return B.v(x, yAt(ys, i, x, z) + y, z, fnx, ny, fnz, ...col.map(v => v * sh), u, arc, det); }; // [BLDG-A5g] 단면 두 끝 정점 · main: 끝점별 지면 높이
      const va = V(oa, ya, 0), vb = V(ob, yb, 1);
      if (prev >= 0) { B.tri(prev, prev + 1, va, fnx, ny, fnz); B.tri(prev + 1, vb, va, fnx, ny, fnz); }
      prev = va;
    }
  }
}

function rbtIsland(B, cx, cz, r0, roadY) {
  const N = 32, r1 = max(0.8, r0 - 0.55), ring = [], pt = (i, r, a = i * 6.283185 / N) => [cx + Mcos(a) * r, cz + Msin(a) * r]; // [BLDG-A36] 링 점 공용(같은 각도식, X24 7위)
  for (let i = 0; i <= N; i++) ring.push(pt(i, r0));
  extrude(B, ring, roadY, [[0, 0], [0.05, 0.23], [0.55, 0.25]], CURB);
  const ctr = B.v(cx, heightAt(cx, cz) + roadY + min(0.85, 0.38 + r1 * 0.04), cz, 0, 1, 0, ...TURF, 0.06, 0.06, -1);
  let prev = -1;
  for (let i = 0; i <= N; i++) {
    const [x, z] = pt(i, r1);
    const v = B.v(x, heightAt(x, z) + roadY + 0.24, z, 0, 1, 0, TURF[0] * 0.88, TURF[1] * 0.88, TURF[2] * 0.88, 0.06, 0.06, -1);
    if (prev >= 0) B.tri(ctr, v, prev, 0, 1, 0);
    prev = v;
  }
}

function buildViaduct(B, P, ys, w, c, isNear, onGround) {
  const hw = w * 0.5, bw = hw * 0.64;
  // [BLDG-A5g] 양쪽 가장자리 두께 t 벽(y0~y1) 공용 — 연석·방음벽 같은 식·같은 순서
  const rail = (P, ys, t, y0, y1, col, d) => { for (const s of [1, -1]) { const a = s > 0 ? hw - t : -hw, b = s > 0 ? hw : -(hw - t); extrude(B, P, ys, [[a, y0], [a, y1], [b, y1], [b, y0]], col, d); } };
  extrude(B, P, ys, [[hw, 0], [hw, -0.48], [bw, -1.38], [-bw, -1.38], [-hw, -0.48], [-hw, 0]], CONC);
  rail(P, ys, 0.36, 0, 0.98, CURB);
  if (!isNear) return;
  if (c === 0) {
    const sp = [], sy = [];
    for (let i = 0; i < P.length; i++) if (ys[i] - heightAt(P[i][0], P[i][1]) > 2.6) { sp.push(P[i]); sy.push(ys[i]); }
    if (sp.length >= 2) rail(sp, sy, 0.1, 0.98, 3.05, BARR, -2);
  }
  let acc = 0, nextP = 18;
  for (let i = 1; i + 1 < P.length; i++) {
    acc += sl(P, i);
    const [px, pz] = P[i];
    if (acc < nextP || ys[i] - heightAt(px, pz) < 3.4) continue;
    nextP = acc + 32;
    const [nx, nz] = segN(P, i), capY = ys[i] - 2.45;
    box(B, px, capY, pz, min(w * 0.7, 12.5), 1.12, 1.7, CONC, nx, nz, -1);
    const cols = w > 16 ? [-w * 0.22, w * 0.22] : [0];
    for (const co of cols) {
      const cx = px + nx * co, cz = pz + nz * co;
      if (onGround && cols.length === 1 && onGround(cx, cz, 0.8)) continue;
      const cg = heightAt(cx, cz) - 2.5;
      box(B, cx, cg, cz, 1.9, capY - cg + 0.1, 1.5, CONC, nx, nz, -1);
    }
  }
}

const pointInPoly = (x, z, P) => insideWithMargin(P, P.length >> 1, x, z, 0);

// These three archive footprints trace Dobongsan's two Line 1 canopies
// (OSM platforms 624700677–680) and the Line 7 platform hall (OSM 201236014).
function dobongsanCanopy(x0, x1, z0, z1) {
  if (z0 < -13765 || z1 > -13542 || z1 < -13566) return 0;
  return x0 >= 5988 && x1 <= 6026 && z1 - z0 > 215 ? 4 : x0 >= 6017 && x1 <= 6080 && z1 - z0 > 160 && z1 - z0 < 166 ? 6 : 0;
}

function buildPlatformCanopy(B, P, z0, z1, ground, clearance, winding, coll, detailed) {
  const roofY = ground + clearance, rc = lin(clearance === 4 ? [0.57, 0.62, 0.65] : [0.67, 0.72, 0.74]), n = P.length >> 1;
  const roof = cap(B, P, roofY + 0.3, 1, rc); cap(B, P, roofY + 0, -1, rc); // [BLDG-A36] 윗면·밑면 정점을 공용 cap으로(같은 값·순서, X24 3위)
  const tris = earcut(P, null, 2);
  for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i], b = tris[i + 1], c = tris[i + 2];
    B.tri(roof + a, roof + b, roof + c, 0, 1, 0);
    B.tri(roof + n + a, roof + n + b, roof + n + c, 0, -1, 0);
  }
  const ori = winding < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], bx = P[j * 2], bz = P[j * 2 + 1], L = hypot(bx - ax, bz - az);
    if (L >= 0.05) wq(B, ax, az, bx, bz, roofY, roofY + 0.3, ori * (bz - az) / L, ori * (ax - bx) / L, ...rc);
  }
  const pc = lin([0.72, 0.73, 0.73]);
  for (let z = z0 + 8; z < z1 - 5; z += detailed ? 16 : 32) {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const az = P[j * 2 + 1], bz = P[i * 2 + 1];
      if ((az > z) === (bz > z)) continue;
      const x = P[j * 2] + (P[i * 2] - P[j * 2]) * (z - az) / (bz - az);
      if (x < lo) lo = x; if (x > hi) hi = x;
    }
    if (hi - lo < 1) continue;
    for (const f of clearance === 6 ? [0.15, 0.85] : [0.5]) {
      const x = lo + (hi - lo) * f;
      if (!pointInPoly(x, z, P)) continue;
      const y = heightAt(x, z) - 0.2;
      box(B, x, y, z, 0.4, roofY - y, 0.4, pc);
      if (detailed) coll.push({ pts: [x - 0.2, z - 0.2, x + 0.2, z - 0.2, x + 0.2, z + 0.2, x - 0.2, z + 0.2], x0: x - 0.2, x1: x + 0.2, z0: z - 0.2, z1: z + 0.2, top: roofY });
    }
  }
}

// [T30] 기본 건물 외벽 디테일 상수 (Near LOD 전용)
const COPING_H = 0.9;          // 옥상 난간(파라펫) 무창 띠 높이 m
const COPING_TONE = 1.12;      // 벽색 대비 코핑 밝기
const COPING_GLASS = lin([0.62, 0.64, 0.66]); // 커튼월 금속 코핑
const AO_H = 3.2;              // 지면 접촉 음영 높이 m (지반 기준)
const AO_BASE = 0.62;          // 외벽 하단 밝기 배수
const PILOTI_COL = lin([0.3, 0.3, 0.31]); // [T38] 다세대 1층 필로티(빈 주차 공간) 톤 — 절차적 표현(추정)
const PILOTI_P = 0.5; // [BLDG-A23] PILOTI_D = 0.8(사용처에 숫자로) — [B35] 필로티 빈 칸 후퇴 깊이 = 모서리 기둥 폭(m) — 절차적 추정
const HIP_P = 0.3;
const GABLE_COL = [lin([0.3, 0.4, 0.52]), lin([0.44, 0.45, 0.46])]; // [T48] 공장 강판 지붕(추정)
const BALC_H = 1.2; // [BLDG-A23] BALC_OUT = 0.2(사용처에 숫자로) — [T42] 판상형 아파트 발코니 난간 띠 높이·돌출 m (절차적 추정)
const SLAB_ASPECT = 1.8;       // [T32] 판상형 아파트 판정 종횡비 (장축/단축)
// [BLDG-A23] ROOFTOP_TANK_P = 0.7(사용처에 숫자로) — [T33] 저층 주거 옥상 물탱크 확률
const ROOFTOP_AC_P = 0.35;     // [T33] 옥상 실외기 확률
const TANK_COL = [[0.78, 0.80, 0.82], [0.25, 0.45, 0.70], [0.45, 0.65, 0.50], [0.25, 0.45, 0.70], [0.88, 0.88, 0.85]].map(lin); // 스테인리스·청색 FRP·연녹·백색
const AC_COL = lin([0.86, 0.86, 0.82]);

// [BLDG-B] 중심 (x,z), 축 (ux,uz) 방향 반폭 a · 수직 반깊이 b 회전 사각형 꼭짓점 [x0,z0,…] (4점)
const rect4 = (x, z, a, b, ux, uz) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([s, t]) => [x + s * a * ux - t * b * uz, z + s * a * uz + t * b * ux]);

function buildChunkMesh(buf, lod, skip) {
  const isNear = lod === 'near';
  const ch = decodeChunk(buf);
  const noWallDetail = 10000;
  const wallB = new GeoBuf(noWallDetail), glassB = new GeoBuf(), shopB = new GeoBuf();
  const detB = new GeoBuf(noWallDetail); // [T46] 근거리 전용 디테일(발코니·코어 옥탑·물탱크·실외기) — 청크 거리로 숨김
  const roadB = new GeoBuf(0), waterB = new GeoBuf();
  const hcx0 = ch.tx * CHUNK_SIZE, hcz0 = ch.tz * CHUNK_SIZE;
  const maskHan = bboxTouchesHanBridges(hcx0 - 20, hcz0 - 20, hcx0 + CHUNK_SIZE + 20, hcz0 + CHUNK_SIZE + 20);
  const ways = [], GS = 25, gndG = new Map();
  for (const r of ch.roads) {
    const pts = [];
    for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]);
    const base = { c: r.c, w: r.w, b: !!(r.flags & RFLAG_BRIDGE), o: !!(r.flags & RFLAG_ONEWAY), u: !!(r.flags & RFLAG_BUSLANE) }; // [BLDG-A36c] 내부 도로 객체 키 축약: b 다리·o 일방·u 버스·t 회전교차로 중심·y 노면 높이·s 보도 구간(roadSegs로 내보낼 때 원래 키 복원, X24 4위)
    if (maskHan && r.c !== 8 && pts.length > 1) for (const run of splitPolylineOutsideHanWater(pts)) ways.push({ ...base, pts: run });
    else ways.push({ ...base, pts });
  }
  if (isNear) ways.forEach((r, wi) => {
    if (r.c > 7) return;
    const P = r.pts, hw = r.w * 0.5, pad = hw + (r.c <= 4 && !r.b ? 14 : 2);
    for (let i = 0; i + 1 < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, L = hypot(dx, dz) || 1;
      addGrid(gndG, GS, ax, az, bx, bz, pad, [ax, az, bx, bz, hw, dx / L, dz / L, wi, r.c, r.b ? 1 : 0]);
    }
  });
  const onRoad = (x, z, pad = 0, mc = 7) => {
    for (const s of gndG.get(gKey(x, z, GS)) || [])
      if (s[8] <= mc && segDist(x, z, s[0], s[1], s[2], s[3]) < s[4] + pad) return true;
    return false;
  };
  const coll = [], veto = [];
  let bIdx = -1;
  const DQ = []; // [BLDG-C] 지연 배치(파라펫): [검사점 [x,z] 목록, 생성 함수, 높이 조건 Y] — 모든 건물 충돌체가 모인 뒤 검사
  const street = (x, z, p) => onRoad(x, z, p, 4), mainSt = (x, z, p) => onRoad(x, z, p, 3); // [BLDG-A5bv] 병합: 통합본 street(c ≤ 4)·mainSt(c ≤ 3) = main onRoad 등급 인자 별칭(A5aq 보정 3)

  // ── 건물 ──
  // [BLDG-A4] 건물 풋프린트 25m 격자 — 차양 끝·간판 모서리가 (맞벽 이웃 포함) S 아닌 건물 안인지(S 생략 시 모든 건물)
  const bg = grid25(), inB = (x, z, S) => bg.at(x, z).some(Q => Q !== S && pointInPoly(x, z, Q));
  const inR = (x, z, r, S) => [-r, 0, r].some(a => [-r, 0, r].some(b => inB(x + a, z + b, S))); // [BLDG-A7] 정사각 r 반폭 모서리·변 중점·중심
  if (isNear) for (const { pts: Q } of ch.buildings) {
    const X = Q.filter((_, i) => !(i & 1)), Z = Q.filter((_, i) => i & 1);
    bg.add(min(...X), min(...Z), max(...X), max(...Z), Q);
  }
  // [BLDG-B] 설치점이 모두 도로 밖이고 어느 건물 풋프린트(자기 포함)에도 안 들어가는지 — 캐노피·게양대 생략 판정 ([BLDG-A5] 격자 inB 재사용, 결과 동일)
  for (const b of ch.buildings) {
    bIdx++;
    const h = b.h, k = b.k, isFill = !!(b.flags & BFLAG_FILL);
    const P = b.pts, n = P.length >> 1;
    if (n < 3) continue;
    let gmin = Infinity, gmax = -Infinity, gsum = 0, cx = 0, cz = 0, s = 0, bl = 0, ax = 0, az = 0, EL = []; // [BLDG-C26] EL 변 길이(i→i+1) · bl·ax·az: 최장변 길이·단위 방향([T32] 판상형 장축, 원래 판상형 블록 안 루프와 같은 순서·비교)
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const x = P[i * 2], z = P[i * 2 + 1], g = heightAt(x, z);
      gmin = min(gmin, g); gmax = max(gmax, g); gsum += g; cx += x; cz += z;
      x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z);
      const j = (i + 1) % n, ex = P[j * 2] - x, ez = P[j * 2 + 1] - z, L = hypot(ex, ez);
      s += x * P[j * 2 + 1] - P[j * 2] * z;
      EL[i] = L; if (L > bl) { bl = L; ax = ex / L; az = ez / L; }
    }
    let a0 = Infinity, a1 = -Infinity, w0 = Infinity, w1 = -Infinity; // [BLDG-C26] 최장변 축(a)·수직축(w) 투영 범위 — [T32] 판상형(원래 그 블록 안에서만 계산)
    for (let i = 0; i < n; i++) {
      const x = P[i * 2], z = P[i * 2 + 1], a = x * ax + z * az, w = -x * az + z * ax;
      a0 = min(a0, a); a1 = max(a1, a); w0 = min(w0, w); w1 = max(w1, w);
    }
    cx /= n; cz /= n;
    const bA = (x1 - x0) * (z1 - z0), bM = min(x1 - x0, z1 - z0); // [BLDG-C26] bbox 면적·짧은 폭(옥탑·옥상 소품 공용, 같은 식)
    const rR = (a, b) => rnd(round(a), round(b)), hr = (a, b) => rR(cx * a, cz * b); // [BLDG-A5] 건물 중심 해시 공용 · [BLDG-C26] rR: 반올림 두 좌표 해시(같은 식)
    const tv = (i, f) => [cx + (P[i * 2] - cx) * f, cz + (P[i * 2 + 1] - cz) * f], cb = (pts, x, z, r, y, o) => coll.push({ pts, x0: x - r, z0: z - r, x1: x + r, z1: z + r, top: y, ...o, bx: x0, bz: z0 }); // [BLDG-A9] 중심→꼭짓점 i 비율 f 점 · 중심 (x,z) 반폭 r 상자 충돌체(같은 키 순서)
    if (ch.tx === 12 && ch.tz === -28) {
      const clearance = dobongsanCanopy(x0, x1, z0, z1);
      if (clearance) {
        buildPlatformCanopy(wallB, P, z0, z1, gmax, clearance, s, coll, isNear);
        continue;
      }
    }
    // Heungnyemun (OSM way 1203368739), visible through Gwanghwamun's arches.
    // Keep the sourced footprint and collision, using the existing tiled-roof and solid atlas texels.
    const palaceGate = ch.tx === -1 && ch.tz === -3 &&
      abs(cx + 98.6) < 2 && abs(cz + 1160) < 2 &&
      abs(x1 - x0 - 21.9) < 1 && abs(z1 - z0 - 16.2) < 1;
    const gc = heightAt(cx, cz);
    const base = gmin - 1.2, top = max(min(gsum / n, gc) + h, gmax + 2.6);
    const r = hr(3, 3), r2 = rR(cz * 5, cx * 2);
    const ov = !palaceGate && !isFill && BLDG_COL.find(c => (cx - c[0]) ** 2 + (cz - c[1]) ** 2 < c[2]);
    const glass = ov ? ov[12] === 4 : !palaceGate && !isFill && procGlass(b.flags, k, h, r2);
    const pal = glass ? GLASS : (WALL[k] || WALL[0]);
    const roofIdx = unpackRoofIndex(b.flags);
    // [BLDG-C36·C36b] 한옥 기와지붕을 실제로 얹는 동(gw — 아래 C26b 형태 판정) 외벽 = 흰 회벽, 건물 해시 r로 lin 전 sRGB에서 −0~0.05(선형 밝기 기준 최대 약 12% 어둡게 — (0.81/0.86)^2.2 ≈ 0.877, BLDG-A5bd) 변주 —절차적 추정(실제 한옥 외벽 재료 데이터 아님, 지붕 형태 판정과 같은 대상만 골라 흰 벽·한옥 지붕을 일치)
    const roofIsGiwa = palaceGate || (k === 2 && 33025 >> roofIdx & 1); // [BLDG-A5be] roofIdx ∈ {0, 8, 15} 비트 마스크(1 + 2⁸ + 2¹⁵ = 33025, 출력 동일) — 전제: roofIdx < 32(시프트는 하위 5비트만 봄). 팔레트는 0~15뿐이고 전 청크 실측 1~15
    const gA = (a1 - a0) / 2, gB = (w1 - w0) / 2, gw = roofIsGiwa && !palaceGate && h <= 8 && abs(s) > 6.4 * gA * gB && gA >= gB && gB <= 5 && gB >= 1.5; // [BLDG-C25·C26b] 한옥 지붕 판정(외벽색에 쓰려고 앞으로 옮김, 식 불변) — gA·gB OBB 반길이·반폭, |s| = 면적×2
    // [ARCH-3] 메인이 arch-inst 검증 후 설정한 비트 = 아키타입 인스턴스로 그림 → 렌더 메시만 생략(충돌 폴리곤 유지).
    // 유리 커튼월·채움·흥례문·21m 이상(고층 외벽 셰이딩 경로 Push7 담당)은 기존 메시를 유지하고 veto로 돌려보내 메인이 해당 인스턴스를 뺀다.
    // [BLDG-A5bv·C60] 병합: 기와 한옥(gw)도 교체 제외(veto — 기와지붕·회벽 유지, 그래서 판정을 gw 계산 뒤로), 생략 경로 충돌체에도 k·gw(통합본 소품 isBldg·k 판정·한옥 지붕 콤보가 읽음)
    if (skip?.[bIdx >> 3] >> (bIdx & 7) & 1) {
      if (!ov && !glass && !palaceGate && !isFill && !gw && h < 21) { if (isNear) coll.push({ pts: P, x0, z0, x1, z1, top, k, gw }); continue; }
      veto.push(bIdx);
    }
    const tw = (hr(17, 19) - .5) * -.04, tv0 = .93 + r2 * .14, ac0 = ov && ov.slice(9, 12), dm = ov ? ov[13] : 0;
    const wc = ov ? ov.slice(3, 6) : lin(palaceGate ? [.47, .23, .17] : gw ? [.86, .84, .78].map(v => v - r * .05) : pal[fl(r * pal.length)].map((v, i) => min(1, max(0, v * tv0 + (i - 1) * tw))));
    const ovDet = ov && ov[12] < 4 ? 5000 + ov[12] * 1000 : 0;
    let rc = ov && ov[6] >= 0 ? ov.slice(6, 9) : lin(palaceGate ? [.22, .23, .24] : roofIdx > 0 && ROOF_PALETTE[roofIdx] ? ROOF_PALETTE[roofIdx].map((v, _, a, t = .93 + hr(7, 7) * .14) => min(1, v * t)) : k === 2 && r > .35 ? ROOF[1 + fl(rnd(round(cz), 7) * 2)] : ROOF[r > .7 ? 3 : 0]);
    const W = (glass && isNear) ? glassB : wallB;
    // [T55] 창 간격: 다세대·상업·공공은 건물 해시 0.8~1.15배(같은 리듬 반복 완화), 12m+ 공장은 1.6m 띠창 — 절차적 추정
    const bay = glass || (k === 6 && h >= 12) ? 1.6 : k === 1 ? 3.0 : k === 4 ? 3.3 : (k === 3 ? 3.6 : 3.3) * (0.8 + 0.35 * hr(13, 13));
    const floor = glass ? 3.8 : k === 4 || k === 7 ? 3.6 : k === 1 ? 2.9 : 3.1;
    const shopOK = !palaceGate && isNear && (h >= 6.5 || k === 3 && abs(s) > 60) && (k & 3) > 1; // [B68] 병합: main처럼 공공(k=7)도 길가 1층 유리 상가 띠(B43 제외 철회 — 병합본에서 main 1층 유리가 사라지던 회귀, C71b) · 허용 2·3·6·7 · [T58] k=6 공장도 도로면 1층 띠(회색 화물 셔터) · [B38] 상업(k=3)은 1층도 · [B39] bbox 30㎡ 이하(매점·초소·부속 상자) 제외 · [BLDG-A5ax] bbox 대신 실면적 |s|/2 > 30(기운 동은 bbox가 최대 2배 — A5aw nit 4) — h ≥ 3 대신(1층 기본 3.5m라 h < 3 대상 0동, 출력상 −174동) — 길가 1층 상가 앞면, 띠 위끝은 아래 st에서 옥상 0.6m 아래로 제한(절차적 추정 · k=3에 미분류 기본값이 섞여 길가 창고·부속동에도 붙을 수 있음) · [B43] 공공(k=7) 제외는 B68에서 철회((k & 3) > 1 = 1·4·5 제외, main과 같은 범위)
    const detailFacade = isNear && !isFill && !roofIsGiwa && h >= 6 && top - base > 6;
    // [T35] 외벽(코핑 제외) 높이를 정수 층으로 나눠 창문 줄이 맨 위에서 잘리지 않게 층고 보정 (±층고 절반 이내)
    const facadeTop = detailFacade ? top - COPING_H : top, facadeH = facadeTop - gc;
    const rows = max(1, round(facadeH / floor));
    const floorA = k == 2 && h < 6 && facadeH < 3.96 && facadeH > 2.4 ? floor : facadeH > floor * 0.6 ? facadeH / rows : floor; // [BLDG-A5br] 경계 3.96·2.4(A5bq nit 1·2): 창 v 0.28~0.77·2층 유리 v 1.28 × 3.1 = 0.87~2.39m·3.968m — 외벽 2.4m 이하(창 위끝 잘림 9동)·3.96m 이상(2층 유리 ≤ 3.2cm 띠 346동)은 옛 층고 그대로 · [B52] 6m 미만 k=2 단층(외벽 4m 미만) 층고 = floor(3.1) 그대로 — 한 층을 외벽 높이(약 3.5m)로 늘려 창 1.72m·창턱 0.98m '상가 창'이던 것을 창 1.52m·창턱 0.87m 주택 창으로(4m 이상은 그대로: 지붕선에 잘린 2층 창 방지), 절차적 추정
    // [T32] 판상형 아파트 측벽: 풋프린트 장축(최장변 방향) 종횡비 ≥ 1.8이면 장축에 수직인 짧은 변은 무창 측벽
    const slabW = k === 1 && h >= 15 && !glass && n >= 4 && w1 - w0 > 4 && (a1 - a0) / (w1 - w0) >= SLAB_ASPECT ? w1 - w0 : 0; // [T32] 판상형 아파트 측벽: 풋프린트 장축(최장변 방향) 종횡비 ≥ 1.8이면 장축에 수직인 짧은 변은 무창 측벽 · [BLDG-C26] 축·범위는 위 공용 계산
    const balc = detailFacade && k === 1 && h >= 15 && !glass; // [T43] 판상형(slabW>0) 포함 15m+ 아파트 전체
    // [T44] 직사각형 다세대 모임지붕(절차적 추정): 4각·각 모서리 직각 근사·장단변 4m+일 때 해시 30% · [BLDG-C26] Near(detailFacade)·Mid 조건 합침: h≥9 아래에서 detailFacade = isNear && (!isFill && !roofIsGiwa && top−base>6)라 두 갈래의 합 = 괄호 없는 공통 조건(같은 판정)
    let hipRise = 0; // [BLDG-C19] 모임지붕 판정을 Near·Mid 공통으로(Mid 조건 = detailFacade에서 isNear만 뺀 것) — Mid에도 같은 모임지붕을 지어 C16 !hipRise 색 판정과 지붕 형태가 LOD 사이에서 같아짐(4차 재리뷰 important 2, Mid 이음매 약 1.07만 동)
    const gable = k === 6 && !glass && isNear && !isFill && h > 3 && h < 12 && n === 4; // [T48] 저층 공장 박공지붕 · [B41] 하한 4 → 3m 초과(1층 기본 3.5m 창고 포함, 절차적 추정 — '>= 3'과 같은 대상, 이 표기가 gzip −B)
    if (gable || (k === 2 && !glass && !isFill && !roofIsGiwa && top - base > 6 && h >= 9 && h < 20 && n === 4 && hr(5, 5) < HIP_P)) {
      // [BLDG-A5s] 네 모서리 검사(every) · [BLDG-C26] 변 길이는 첫 루프 EL(같은 식), 모서리 i에서 변 i만 4m 검사(네 모서리가 네 변을 한 번씩 = 원래 두 변 검사와 같은 판정)
      if ([0, 1, 2, 3].every((i, _, A, a = (i + 3) % 4, b = (i + 1) % 4) => EL[i] >= 4 && abs((P[i * 2] - P[a * 2]) * (P[b * 2] - P[i * 2]) + (P[i * 2 + 1] - P[a * 2 + 1]) * (P[b * 2 + 1] - P[i * 2 + 1])) <= 0.17 * EL[a] * EL[i]))
        hipRise = min(gable ? 2 : 2.4, min(EL[0], EL[1]) * (gable ? 0.15 : 0.3)); // [B44] 출력 동일 축약: min(상한, 짧은 변 × 기울기) 한 식
    }
    // [BLDG-C16] 저층 주거(k=2, 15m 미만 — 저층 아파트 규칙과 같은 경계, 정확히 15m인 839동 0.18% 제외) 평지붕 옥상 = 서울 주택가 녹색 우레탄 방수 — 정사영상 육안 추정(실측 아님) 60~70%:
    //   보정 팔레트(T14 calibrated-estimate)가 녹색(1·2)인 것 + 나머지 평지붕(3·5·6·7 — 저층 k=2 평지붕에 쓰이는 색은 이 6개뿐)의 해시 28% → 약 66%, 채도 낮은 2톤, 그 밖은 기존 색. 모임지붕·기와 제외
    if (k === 2 && h < 15 && !hipRise && !roofIsGiwa && (r * 9 % 1 < .28 || roofIdx < 3)) rc = lin(ROOF[roofIdx % 2 + 1]); // [BLDG-C44] 선택 해시 = r의 외벽색 칸(WALL[2] 9색 → floor(r × 9)) 안 소수부 r × 9 % 1 — 외벽색과 독립(유리 동은 GLASS 팔레트라 칸이 다르지만 28% 균등은 같음, A5bh nit 1)(B46: r 그대로면 색 0~2 녹색 84%·나머지 46% → 색마다 66%), 녹색 동 수 거의 같음(−0.08%). r2(B47 필로티)와 별개 · 톤은 보정 팔레트 번호 홀짝(1·3·5·7 → ROOF[2], 2·6 → ROOF[1]). 톤 = 기존 ROOF[1] 청록회 #5c856b · ROOF[2] 연두회 #6b947a(채도 0.31·0.28, 팔레트 1번 #2d6e57은 0.59)
    const piloti = k === 2 && r2 < PILOTI_P && !glass && detailFacade && h >= 9 && h < 20; // [B47] 필로티 선택 해시 r → r2(외벽색 floor(r·9)과 같은 r을 쓰던 결합 제거 — 색 0~3 전부·5~8 전무이던 것이 색마다 약 50%. C44 녹색 옥상 r·9%1과도 다른 해시), 절차적 추정
    const lr = !hipRise && (k === 2 || k === 1 && h < 15) && h < 20, para = detailFacade && !glass && lr && h >= 9; // [BLDG-C7] 짧은 변(<1.2m)이 40% 이상인 들쭉날쭉한 풋프린트는 제외 · [BLDG-C] 평지붕 3층+ 다세대·저층 아파트 옥상 난간(삼각형 예산으로 h≥9)
    let proceduralFacade = hipRise ? (gable ? FACADE_GABLE : FACADE_HIP) : 0;

    const lightV = windowUvOffset(windowBuildingSeed(cx, cz), k !== 1 && k !== 2 && (glass || k === 3 || k === 7));
    let per = 0, win = 0, sh = 0, q0 = DQ.length, PG; // [BLDG-A35b] PG: 이 건물의 묶인 파라펫 띠 항목(DQ 콜백이 건물별로 캡처 — 건물 고유 식별) // [BLDG-B] cano: 학교·공공 현관 캐노피 1회 · [BLDG-C7] sh 짧은 변 수 · [FUN-06] win: 창 있는 외벽 칸 수(측벽 제외) — 야간 점등은 창별 균일 해시라 기대 점등 창 수 ∝ win×층
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
      const dx = xj - xi, dz = zj - zi, L = hypot(dx, dz);
      if (L < 0.05) continue;
      const ux = dx / L, uz = dz / L, ep = (t, o) => [xi + dx * t + nx * o, zi + dz * t + nz * o]; // [BLDG-A5b] 변 위 t 지점에서 바깥 o m (nx,nz는 아래에서 확정 후 호출)
      let nx = dz / L, nz = -dx / L; if (s < 0) { nx = -nx; nz = -nz; }
      const shade = 0.9 + 0.1 * abs(nx);
      const bays = max(1, round(L / (k === 4 && nz < -.5 ? 1.6 : bay) * (gw + 1))), u0 = round(per), u1 = u0 + bays; // [BLDG-C37] 한옥 지붕 동(gw)은 칸 폭 절반·밀도 2배(반올림을 2배 뒤에 해 짧은 변도 0.5칸 조각 없이 정수 칸, 비대상은 ×1이라 불변) — 창살창 근사, 절차적 추정(실제 창호 근거 아님. 진짜 창살 무늬는 streamer 창 텍스처 몫) // [B44] 학교(k=4) 북향 면(nz < −0.5) = 복도 창 띠(창 간격 1.6m — 12m+ 공장 띠창과 같음) · '남향 교실·북측 복도' 배치 관행 절차적 추정(개별 학교 실측 아님)
      let lo = base;
      if (shopOK && L >= 3) {
        const mx = (xi + xj) * 0.5, mz = (zi + zj) * 0.5;
        // [T53] 다세대(k=2)는 c≤3 도로에 면하거나 건물 해시 22%만 상가 띠 — 골목 1층은 대부분 공동현관·필로티(절차적 추정)
        const fr = (f, d, p = 2) => f(mx + nx * d, mz + nz * d, p); // [BLDG-A5] 외벽 법선 앞 d m 도로 샘플
        if ((k !== 2 || fr(mainSt, 4) || fr(mainSt, 10) || hr(11, 11) < 0.22) && (fr(street, 4) || fr(street, 10) || fr(street, 16, 1))) {
          const sc = lin(SIGN[fl(rR(mx, mz) * SIGN.length)]);
          const st = min(gc + 4.2, top - .6, facadeTop), b0 = max(base, gc), sb = max(1, round(L / 4.5)), vb = (b0 - st) / 4.2 + 1 + lightV; // [B22] 띠는 max(base, st − SHOP_H)부터(v ≥ 0 — 경사지에서 기초 벽에 띠 무늬가 한 번 더 나오던 텍스처 반복 결함) · [B38] st ≤ 옥상 − 0.6m(1층 상가 띠가 지붕을 뚫지 않게 — 기존 6.5m+ 건물은 경사지 19면만 해당) · [BLDG-A5ax] ≤ facadeTop도(detailFacade면 top − 0.9: 띠가 coping 띠·뒤집힌 외벽 0.3m와 겹쳐 깜빡이던 20면, A5aw nit 2 — h < 6은 facadeTop = top이라 같음)
          // [T58] 공장 도로면 1층 화물 셔터(절차적 추정): 상가 재질(밤 발광) 대신 외벽 무창 텍셀(0.06, 야간 발광 맵 검정) 두 띠 — 회색 셔터판 + 밝은 간판대
          if (k === 6) {
            wq(wallB, xi, zi, xj, zj, base, st - 1.1, nx, nz, 0.2, 0.21, 0.22); wq(wallB, xi, zi, xj, zj, st - 1.1, st, nx, nz, 0.5, 0.5, 0.48);
            // 셔터 칸 사이 기둥(상가 텍스처와 같은 약 4.5m 칸): 폭 0.36m 어두운 띠, 외벽에서 0.03m 띄워 깜박임 방지
            for (let f = 1; f < sb; f++) wq(wallB, ...ep(f / sb - 0.18 / L, 0.03), ...ep(f / sb + 0.18 / L, 0.03), base, st - 1.1, nx, nz, 0.03, 0.03, 0.03); // [B50] 출력 동일 축약: 셔터 기둥 a·c 변수 인라인
          } else {
            quad(shopB, [[xi, b0, zi, u0, vb], [xj, b0, zj, u0 + sb, vb], [xj, st, zj, u0 + sb, 1 + lightV], [xi, st, zi, u0, 1 + lightV]], nx, 0, nz, ...sc); // [T45] 건물 둘레의 창 칸 번호와 점등 시드 유지
            wq(wallB, xi, zi, xj, zj, base, b0, nx, nz, ...wc.map(v => v * shade), 0); // [B22] 그 아래 드러난 기초 = 외벽색 무창 석재 기단(detail 0 → 셰이더 화강석)
          }
          lo = st;
          if (k === 3 && h >= 12 && h < 26 && n < 6 && r2 > 0.8) { // [BLDG-A] 상업 길가 면: 4~8층·≤5각 외곽 20%는 길가 면마다 옥상 가장자리 간판 틀(철골 다리 2 + 무창 단색 판) — 절차적 추정 // [B50] 출력 동일 축약: 옥상 간판 틀 조건(h·n·r2)을 바깥 if로(w·px·pz는 순수 계산)
            const w = min(L * 0.6, 8), px = mx - nx * 0.6, pz = mz - nz * 0.6;
            // [B32] 면 전체 차양(간판색, k=3 면 70%) 제거 — 상가 칸 차양으로 대체(projecting-signs.js, 모든 상가 띠 면의 일부 칸·띠와 다른 색)
            // [BLDG-A3] 간판: 판 네 모서리(다리 바깥 모서리 포함)가 지붕 안일 때만
            if ([-0.5, 0.5].every(a => [-0.1, 0.1].every(b => (b = [px + ux * w * a - uz * b, pz + uz * w * a + ux * b], insideWithMargin(P, n, ...b) && !inB(...b, P))))) { box(detB, px, top + 0.8, pz, w, 2.4, 0.2, sc, ux, uz); for (const f of [-0.4, 0.4]) box(detB, px + ux * w * f, top, pz + uz * w * f, 0.15, 0.8, 0.15, AC_COL); }
          }
        }
      }
      // [BLDG-A5bv] 병합: main T58 공장 화물 셔터 슬랫(a4b2e78f)은 통합본 T58(c0f2cc10, 상가 띠 k=6 셔터 두 띠)과 같은 기능 중복이라 통합본 것만 유지(같은 면 겹침 방지)
      const sideWall = k == 2 && inB(...ep(.25, 2)) && inB(...ep(.75, 2)) || slabW > 0 && abs(dx * ax + dz * az) / L < 0.5 && L <= slabW * 1.25; // [BLDG-C76] 면 역할: 주택·다세대(k=2) 면 25·75% 지점 바깥 2m가 둘 다 이웃 건물 안 = 맞벽(이웃 벽 2m 이내) 옆면 → 무창 측벽 경로 재사용(창 텍셀 0.06·톤 0.94·창 수 제외). 기준은 ai-cx1 X29(475만 변, 25·50·75% 중 2점 이상 ≤2m = 맞벽 후보 k=2 20.1%)의 2점 근사 — 이격 거리·창 유무는 절차적 추정, 정면·뒷면은 그대로
      const sw = sideWall ? 0.94 : 1; // 무창 측벽은 벽색보다 약간 어둡게 (평면 단색 판 구분)
      const [r0, g0, b0] = wc.map(v => v * shade * sw);
      const uLo = palaceGate || sideWall ? 0.06 : u0, uHi = palaceGate || sideWall ? 0.06 : u1;
      // Interpolate the terrain baseline along the facade edge.
      const [gi, gj] = W === wallB ? [heightAt(xi, zi), heightAt(xj, zj)] : [0, 0];
      // [T30] Near LOD 기본 건물: 상단 0.9m 무창 난간 띠(코핑) + 지면 접촉 음영 행 (정점색·추가 DC 0)
      const aoY = gc + AO_H;
      const ao = detailFacade && lo === base && aoY < facadeTop - 0.5;
      const lb = ao && glass && h >= 20, fA = ao ? lb || AO_BASE : 1; // [BLDG-A5bl] h ≥ 20 가드(A5x와 같은 범위 — 외벽 1줄 저층 유리면 로비 위끝 gc + 1.8·floorA가 facadeTop을 넘어 위 외벽이 뒤집힘, A5bk nit 4 · 현재 데이터 해당 0면) · [BLDG-C53] 유리 타워(Near·상가 띠 없는 면 — A5x 7.6m 무창 석재 띠 대체) 1층 유리 로비: 지면 음영 분할(ao)을 재사용해 기단(base)~지면+1.8층(floorA) 한 칸, 아래 정점 v 1.26 → 창 텍스처 유리 구간(v .28~.77)이 큰 판 하나·위 0.03칸 테두리, 위 정점은 본 외벽과 공유(v 1.8 → 위층 창 줄과 이음), 색 = 본 외벽(shade 포함, 음영 배수 없음 — true = 1). Mid는 로비 없이 본 외벽이 기단부터(v 자연) — 절차적 추정
      const pil = ao && piloti; // 필로티면 하단 창문 정점 불필요
      const wv = (j, y, f = 1) => W.v(j ? xj : xi, y, j ? zj : zi, nx, 0, nz, r0 * f, g0 * f, b0 * f, j ? uHi : uLo, (f === true ? 1.26 : (y - gc) / floorA) + lightV, ovDet || (y - (j ? gj : gi))); // [BLDG-A5] 외벽 정점 j=0 시작·1 끝 꼭짓점(f=1 곱은 값 동일)
      const A = pil ? -1 : wv(0, lo, fA);
      const Bv = pil ? -1 : wv(1, lo, fA);
      let A2 = A, B2 = Bv;
      if (ao) {
        const y = pil ? gc + max(2.6, floorA * .77) : lb ? gc + 1.8 * floorA : aoY; // [B36] 보 밑 = max(지면+2.6m, 1층 유리 위끝 v 0.77) — 층고 3.38m 넘는 면에서 보 아래 유리 띠가 드러나던 것(A5ao nit 2) 방지 · // [B35] 필로티 면은 위 외벽을 지면+2.6m부터(그 0.6m가 빈 칸 위 보 — 외벽 텍스처 v 0.81~1 = 창 위 벽, 유리 없음)
        A2 = wv(0, y);
        B2 = wv(1, y);
        if (pil) {
          proceduralFacade |= FACADE_PILOTI;
          // [T38] 1층 필로티: 무창 단색 텍셀(0.06) + 어두운 톤 → 기둥 사이 빈 주차 공간처럼 보이게 (야간 발광 없음)
          const pc = PILOTI_COL.map(v => v * shade);
          // [T39] 기둥: 양끝 cw(인접 변과 합쳐 모서리 기둥) + 9m 넘는 변은 중간 0.5m 벽색 기둥 사이 빈 공간
          // detail=2: 셰이더 석재 기단(detail<1m) 제외 → 바닥까지 빈 공간
          // [B35] cw 0.35 → PILOTI_D(0.8): 모서리 기둥 폭 = 후퇴 깊이 → 직각 모서리에서 이웃 면 후퇴 공간끼리 겹치지 않음(이웃 면 측면·후퇴면이 지느러미처럼 튀어나오던 것 방지)
          
          // 2.5m 미만 짧은 변(곡선 모서리 분할 등)은 통째로 기둥 → 꼭짓점마다 줄무늬 방지
          const cuts = L < 2.5 ? [L] : L > 9 ? [.8, L * 0.5 - 0.25, L * 0.5 + 0.25, L - .8, L] : [.8, L - .8, L]; // [B44] 출력 동일 축약: cw·mid 변수 제거(숫자 직접, L*0.5±0.25 같은 식) // [B50] 출력 동일 축약: 앞 0 생략 — 아래 루프가 a = 앞 칸 e(처음 0), e = cuts[c]/L, 마지막 L/L = 1에서 멈춤(칸 수·c 홀짝 같음)
          const kc = [r0, g0, b0].map(v => v * 0.86);
          // [B35] 기둥 사이 빈 칸: PILOTI_D m 안으로 들인 어두운 후퇴면 + 양옆 기둥 측면 → 열린 주차층으로 읽힘. 기둥·평면 칸은 보 밑(지면+2.6m)까지
          //   후퇴면·측면은 외벽 위끝까지 세움(보 위는 건물 속이라 안 보임) — 보 밑으로 올려다봐도 천장 대신 어두운 후퇴면이 막아 건물 속이 비치지 않음(천장면 없이, 벽 0.6m 안까지 다가가야 틈)
          //   보(위 외벽 0.6m): 2층 방범창(A5af) 항목의 벽 속에 접힌 받침(벽 뒤 0.35m 안, 낮은 층고에서 지면+2.9m까지 내려옴)이 빈 칸에 드러나지 않게(벽 1.2m 안에서 올려다볼 때만)
          //   [B36] 후퇴 모서리 두 점이 풋프린트 안 + 모든 변에서 0.7m 이상(A5ao nit 1)일 때만 후퇴, 아니면 외벽면 평면(T38 톤) — 90° 안 되는 모서리·좁은 건물에서
          //   이웃 면 후퇴 공간이 이 칸 안으로 지느러미처럼 들어오던 것(전 청크 21,183면, 최대 0.40m)을 7cm 미만으로. 0.79m(완전 제거)는 직각에 가까운 모서리까지 걸러 빈 칸 30%가 평면이 됨
          for (let c = 0, a, e = 0, j; e < 1; c++) {
            a = e; e = cuts[c] / L; j = c & 1 && [a, e].every(t => insideWithMargin(P, n, ...ep(t, -.8), .7)) && .8;
            wq(W, ...ep(a, -j), ...ep(e, -j), lo, j ? facadeTop : y, nx, nz, ...(c & 1 ? pc : kc), 2);
            if (j) wq(W, ...ep(a, 0), ...ep(a, -j), lo, facadeTop, ux, uz, ...kc, 2), wq(W, ...ep(e, 0), ...ep(e, -j), lo, facadeTop, -ux, -uz, ...kc, 2);
          }
        } else { W.tri(A, Bv, B2, nx, 0, nz); W.tri(A, B2, A2, nx, 0, nz); }
      }
      const Cv = wv(1, facadeTop);
      const D = wv(0, facadeTop);
      W.tri(A2, B2, Cv, nx, 0, nz); W.tri(A2, Cv, D, nx, 0, nz);
      if (balc && !sideWall && L >= 6 && (m => [...Array(m + 1).keys()].every(t => [0.1, 0.25].every(o => !inB(...ep((.05 + t * (L - .1) / m) / L, o)))))(ceil(L * 2))) { // [BLDG-C75b] 검사점 0.5m 간격·양끝 0.05m(옛 2m 간격·끝 .05/(m+.1)칸 안쪽): 되살린 길가 면 띠 끝이 표본 사이로 이웃 건물에 들어가던 것(c_10_−23 (5204, −11351)) 차단 · [BLDG-A6·A8] 띠 앞 6×2점이 건물(자기·맞벽 이웃) 안이거나 차도 위면 그 변 생략 · [BLDG-C75] 차도 조건 삭제: 도로 폭이 외벽선까지 닿는 길가 아파트 면(상계 86.7m 면 등)이 통째로 발코니·유리 띠를 잃어 밤에 민벽 창만 보이던 병합 회귀(main은 이 검사 없음) — 차도 위 낮은 띠는 아래 ge(+2.5m)가 막음 · [BLDG-B10] 끝점 안쪽 .05·차도 패드 .1 // [B50] 출력 동일 축약: 단일 호출 clr(옛 [BLDG-B]) 인라인 — m = ceil(L/2)(L = hypot(dx, dz) 같은 값), (t+.05)/(m+.05+.05)·[0.1, 0.25]·차도 패드 .1 그대로
        // [T42·T43] 판상형·탑상형 아파트: 2층부터 층마다 난간 띠(앞면 + 밑면) — 아래 창 절반을 가려 발코니 입면처럼
        const bc = wc.map((v, i) => min(1, v * 0.3 + (i > 1 ? 0.6 : 0.62)) * shade), bu = bc.map(v => v * 0.6); // [BLDG-C76] 출력 동일 축약: 띠색 br·bg·bb 세 이름 → 배열 bc·밑면색 bu(= ×0.6, 옛 U 안 곱셈과 같은 값)
        const q = .1 / L; // [BLDG-B14] q: 실제 띠 면 양끝을 0.1m씩 줄임(발코니 검사점 안쪽 이동 .05·L/(m+.1) < 0.1m — [BLDG-A8·B10] 검사는 B50부터 위 if 조건에 인라인: 변 앞 2m 이하 간격·깊이 0.1·0.25m 2줄이 건물 밖·차도(패드 .1) 밖, 끝점 안쪽 .05로 오목 모서리 자기 날개 회피) — 오목 모서리에서 면 끝이 자기 날개 속에 들어가던 결함
        const ge = max(...[...Array(ceil(L / 2) + 1).keys()].map(t => (t = ep(t / ceil(L / 2), .2), heightAt(...t) + (street(...t, .1) ? 2.5 : 2.2)))); // [BLDG-C75b] 띠 앞 0.2m 지면을 양끝만이 아니라 2m 간격 전 구간에서 보고, 그 점이 차도(패드 .1)면 + 2.5(lowOverRoad 2.4 + 보간 0.1), 아니면 T56 원래 + 2.2 — 중간 차도 여유 보장 + 차도 없는 오르막 면 최하단 띠·FUN-10 디딤판 손실(C75 [2.2, 2.5)m) 복원 // [T56] 경사지 오르막 쪽 지면 아래 층 띠 생략 · [BLDG-C75] 2.2 → 2.5: 위 차도 조건 대신 띠·밑면을 앞 지면 + 2.5m 위로(geometry-check lowOverRoad 기준 2.4 + 지형 보간 여유 0.1)
        let lb = 0, lt = 0;
        for (let f = 1; f < rows; f++) {
          const y0 = gc + f * floorA, y1 = y0 + BALC_H;
          if (y1 > facadeTop - 0.2) break;
          if (y0 < ge) continue;
          lb ||= y1; lt = y1;
          wq(detB, ...ep(q, .2), ...ep(1 - q, .2), y0, y1, nx, nz, ...bc, 2);
          // [T57] 난간 위~윗층 슬래브 0.35m 아래 가로 유리 띠(확장 발코니 창, 절차적 추정) — glassB 재사용·창 칸 UV로 실내 시차
          wq(glassB, xi + nx * .1, zi + nz * .1, xj + nx * .1, zj + nz * .1, y1, min(y0 + floorA - 0.35, facadeTop), nx, nz, 0.78, 0.85, 0.92, undefined, round(L / 1.6), 0.2, 0.96, 0); // [BLDG-A5bv] 병합: main ox/2(= BALC_OUT 0.2의 절반) → nx·0.1(통합본은 ox 변수 없음, 난간 띠는 ep(q, .2))
          // 밑면(그림자 받는 처마): 벽~돌출 끝
          const U = (x, z) => detB.v(x, y0, z, 0, -1, 0, ...bu, 0.06, 0.06, 2);
          const e = U(...ep(q, 0)), g = U(...ep(1 - q, 0)), a2 = U(...ep(q, .2)), b2 = U(...ep(1 - q, .2));
          detB.tri(e, b2, g, 0, -1, 0); detB.tri(e, a2, b2, 0, -1, 0);
        }
        // [FUN-10] 난간 띠 윗면 디딤판: 벽~0.6m 띠, 층마다 lb + i·floorA (roofAt 착지 전용, push 미적용)
        if (lb) {
          const sx = nx * 0.6, sz = nz * 0.6;
          coll.push({ pts: [xi, zi, xj, zj, xj + sx, zj + sz, xi + sx, zi + sz], x0: min(xi, xj, xi + sx, xj + sx), x1: max(xi, xj, xi + sx, xj + sx), z0: min(zi, zj, zi + sz, zj + sz), z1: max(zi, zj, zi + sz, zj + sz), top: lt, lb, ledge: floorA });
        }
      }
      if (detailFacade) {
        // 코핑 띠: 지붕과 같은 단색 아틀라스 텍셀(0.06) → 창문 패턴 없이 벽색보다 약간 밝은 마감 띠
        const cc = (dm & 1 ? ac0 : glass ? COPING_GLASS : wc).map(v => min(1, v * (glass || ov ? 1 : COPING_TONE)) * shade);
        wq(wallB, xi, zi, xj, zj, facadeTop, top, nx, nz, ...cc);
        if (dm) {
          const ac = ac0.map(v => v * shade), ew = (a, b, o, y0, y1) => wq(wallB, ...ep(a, o), ...ep(b, o), y0, y1, nx, nz, ...ac);
          if (dm & 1) ew(0, 1, 0, top, top + 1.35);
          if (dm & 2 && h >= 18 && L >= 4) for (const f of [.38, .74]) { const y = gc + facadeH * f; if (y > gc + 5 && y + 1.1 < facadeTop) ew(0, 1, .05, y, y + 1.05); }
          if (dm & 4 && L >= 6) { const w = .55 / L, y = max(lo, gc + 4.2); for (const a of [0, 1 - w]) ew(a, a + w, .05, y, top); }
        }
        const Q = [.99, .01].map(t => ep(t, -.15)); // [BLDG-A10] 충돌 띠 안쪽 두 모서리(변 99%·1% 지점, 시각 띠와 같은 0.15m 안쪽)
        if (para) L < 1.2 && sh++, [.01, .25, .5, .75, .99].every(t => [-.01, -.15].every(o => pointInPoly(...ep(t, o), P))) && P.every((v, i, _, d = (xi - v) * nx + (zi - P[i + 1]) * nz, t = (v - xi) * ux + (P[i + 1] - zi) * uz) => i & 1 || d < 1e-3 || d > .15 || t < 0 || t > L) && DQ.push([[0, .2, .4, .6, .8, 1].map(t => ep(t, -.05)), () => { // [BLDG-A12] 띠 내부 표본(길이 1·25·50·75·99% × 폭 0.01·0.15m 안쪽) 10점이 모두 소유 풋프린트 안이고 소유 꼭짓점이 띠(변 안쪽 0~0.15m, 변 길이 범위) 안에 하나도 없는 변만(재리뷰 c_3_5: 안쪽 두 모서리만으로는 변 끝 가는 노치를 못 거름, 표본만으로는 표본 사이 노치 꼭짓점을 못 거름) · [BLDG-A10] Q가 소유 풋프린트 안인 변만(바깥 두 모서리는 외벽 위 → 충돌 띠 네 꼭짓점 모두 지붕 안·위) — 오목·예각 꼭짓점의 지붕 밖 띠 방지(A5f 지상 목록 전제)
          // [BLDG-C] 파라펫 본체: 바깥면·안쪽면(0.15m 안쪽) + [BLDG-C7] 윗면 띠(틈 제거, 색 = 변 음영 걷어낸 코핑색 ×1.1 → 모든 변이 같은 색·높이·위 법선이라 볼록 모서리 겹침도 z-fighting이 안 보임) + 충돌 띠
          const pts = [0, 1, 1, 0].flatMap((t, i) => ep(t, i < 2 ? .01 : -.15)), t1 = top + 1, q = 1.1 / shade; // [BLDG-C10] 바깥 변 0.01m 밖·안쪽 변 0.15m 안(이전 ai·aj와 같음)
          wq(detB, ...pts.slice(0, 4), top - .1, t1, nx, nz, ...cc); // [BLDG-C10] 바깥면: 지붕판 가장자리와 같은 평면이던 것을 0.01m 밖으로(밑단 점선 = 지붕판 가장자리 깊이 동률 제거), 아랫변 top−0.1로 코핑과 겹침
          wq(detB, ...pts.slice(4), top, t1, -nx, -nz, ...cc); // 안쪽면(꼭짓점 순서는 tri()가 법선으로 맞춤)
          quad(detB, [0, 2, 4, 6].map(i => [pts[i], t1, pts[i + 1]]), 0, 1, 0, ...cc.map(v => v * q));
          PG ? PG.pts.push(xi, zi, xj, zj, ...Q.flat()) : coll.push(PG = { pts: [xi, zi, xj, zj, ...Q.flat()], x0, z0, x1, z1, top: t1, bx: x0, bz: z0, in: 1 }); // [BLDG-A35·A35b] 이 건물의 띠는 첫 띠 항목 pts에 4점씩 이어 붙임(충돌체 객체 수 ↓). 묶음 기준 = 건물별로 캡처한 PG(A35의 bx·bz 비교는 AABB 최솟값이 같은 다른 건물을 합치던 P1 — Q22). DQ가 건물 순서라 항목 자리·띠 순서 그대로 // [BLDG-A10] 띠는 소유 풋프린트 안(위 검사)이라 소유 건물 bbox로 컬링 · in: 파라펫 띠 표시(pts 0~3 외벽 변, 4~7 안쪽 변) → streamer push가 띠 안 점을 항상 안쪽 변 너머로 민다
        }, top]); // [BLDG-C] detB(근거리), 옥상 착지 높이(top) 불변 · [BLDG-C5] 변을 따라 6점(양끝 포함, 벽 0.05m 안쪽) 중 하나라도 이 옥상보다 높은 다른 건물 안(데이터 겹침·맞벽)이면 그 변 생략
      }
      per += bays; if (!sideWall && !palaceGate) win += bays;
    }
    if (isNear && dm & 8 && insideWithMargin(P, n, cx, cz, 4)) {
      const w = min(bM * .44, 14);
      box(detB, cx, top + .7, cz, w, 2.2, .55, wc, ax, az);
      box(detB, cx, top + 2.9, cz, w + .4, .35, .75, ac0, ax, az);
      for (const f of [-.35, .35]) box(detB, cx + ax * w * f, top, cz + az * w * f, .3, .7, .3, ac0);
    }
    if (sh >= n * 0.4) DQ.length = q0; // [BLDG-C7] 짧은 변(<1.2m)이 40% 이상인 들쭉날쭉한 풋프린트는 파라펫 전체 생략
    // [BLDG-C24] 짧은 변도 파라펫을 그림(세기만 하고 생략하지 않음): 톱니 오목 모서리 틈(C13 zfB)·계단형 변 끝 0.2m 엇갈림(C13 zd)은 이 변이 비어서 생긴 것. C7 생략 이유였던 종이 지느러미는 C7 윗면 띠로 해소됨. 소유 검사(A12 표본·노치)는 그대로 거침

    // 지붕 삼각화 (직접 Float32Array earcut — Vector2 힙 할당 및 Three.js 의존 제거)
    // [BLDG-C25·C26b] 한옥 기와지붕 축소판(절차적 추정 — 형태·물매·처마 깊이 실측 아님): 기와색 저층(≤8m) k=2 중 풋프린트가 최장변 축 OBB(위 a0~w1)를 80% 이상 채우고 장축이 그 변 쪽·단변 3~10m
    //   → 아래 T44 모임지붕 블록이 OBB를 처마 0.6m만큼 키운 직사각형 위에 1단 우진각을 지음(2단 꺾임·팔작은 워커 가드 때문에 생략, C25·C26 보고 참고)
    if (!gw) { // 기와지붕이 평지붕판을 대신함
      const T = earcut(P, null, 2), o = cap(wallB, P, top, 1, rc, roofIsGiwa ? -noWallDetail : noWallDetail);
      for (let t = 0; t < T.length; t += 3) wallB.tri(o + T[t], o + T[t + 1], o + T[t + 2], 0, 1, 0);
    }

    // Near LOD 옥탑 (파라펫·설비실 톤 대비)
    // [BLDG-A5bb] core: 옥탑 코어 유무 공용(T60 옥탑방 회피와 같은 변수) · !hipRise: 모임·박공지붕 경사면에 코어 상자가 묻히던 것 제외(A5ba nit 2)
    const core = isNear && !isFill && !hipRise && bA > 250 && h >= 12 && n >= 4;
    if (core) { // [B41] h > 12 → ≥ 12(층수 기반 정확히 12.0m 대형 평지붕도 옥탑 코어)
      const oc = wc.map((v, i) => v * (i > 1 ? 0.9 : 0.88));
      if (slabW > 0) {
        // [T40] 판상형 아파트: 장축을 따라 약 24m마다 계단·승강기 코어 옥탑(장축 방향 회전 상자, 절차적 추정)
        const len = a1 - a0, cores = max(1, round(len / 24)), cd = slabW * 0.55;
        for (let c = 0; c < cores; c++) {
          const a = a0 + len * (c + 0.5) / cores;
          const ox = a * ax - (w0 + w1) * 0.5 * az, oz = a * az + (w0 + w1) * 0.5 * ax;
          if (insideWithMargin(P, n, ox, oz, min(3, cd * 0.5))) box(detB, ox, top, oz, 6, 3.2, cd, oc, ax, az);
        }
      } else if (insideWithMargin(P, n, cx, cz, bM * .16)) { // [BLDG-C46] 중앙 코어는 상자 전체가 풋프린트 안일 때만(변에서 반대각 0.11√2 ≈ 0.16 bM) — ㄷ·ㅁ·ㄱ자 동의 꼭짓점 평균 중심이 안마당·밖이면 허공에 뜨던 것(C45: 중심 밖 3,457·모서리 밖 16,709동) 생략. core 변수는 그대로(T60 옥탑방 배치 불변)
        box(wallB, cx, top, cz, bM * .22, 3, bM * .22, oc);
      }
    }

    // [T33] 저층 다세대·단독 평지붕 옥상 소품 (물탱크 · 실외기) — 장식용 결정론적 배치(실측 아님), Near LOD 전용
    if (isNear && !isFill && !roofIsGiwa && lr && h >= 6) {
      if (abs(s) >= 80) {
        const hv = hr(11, 13);
        const O = [[cx, cz, bM * 0.16 + 1]], fr = (x, z, r) => O.every(([a, b, q]) => hypot(x - a, z - b) > q + r); // [T61] 옥상 점유 원 [x,z,반경](중앙 코어·물탱크·옥탑방·실외기)과 반경 r 원이 안 겹치는지
        if (hv < .7) {
          const vi = fl(rR(cz * 17, cx * 19) * n);
          const [px, pz] = tv(vi, 0.45);
          const sz = 1.2 + hv * 0.8, hs = sz * 0.5;
          if (insideWithMargin(P, n, px, pz, hs + 0.4) && rect4(px, pz, hs, hs, 1, 0).every((x, i, A) => i & 1 || insideWithMargin(P, n, x, A[i + 1], 0.25)) && !inR(px, pz, hs, P)) { // [BLDG-A7] 다른 건물 안이면 생략 · [BLDG-C] 네 모서리가 파라펫 안쪽선(0.15m)+0.1m 안
            const th = 0.8 + hv * 0.4; // 0.8~1.08m: 점프(정점 0.9m)로 올라설 수 있는 높이
            box(detB, px, top, pz, sz, th, sz, TANK_COL[fl(hv * 97) % TANK_COL.length]);
            O.push([px, pz, sz]); // [T61]
            // [FUN-07] 물탱크도 충돌·착지 대상(점프로 올라설 수 있음) — tank 플래그로 구분
            cb(rect4(px, pz, hs, hs, -1, 0), px, pz, hs, top + th, { tank: 1 }); // [T52] bx,bz: 소속 건물 식별(콤보 판정)
          }
        }
        // [T60] 옥탑방(절차적 추정 — 실측 아님): 평지붕 9m+ 다세대 중 물탱크 없는 건물(약 30%)의 꼭짓점 쪽 폭 3~4m·깊이 3m·높이 2.4m 방(외벽색 밝게) + 문(어두운 칸, 지붕 중심 쪽 면), 착지 충돌체(bx/bz 소속).
        //   방 모서리·변 중점·중심 9점이 지붕 변에서 0.3m(파라펫 0.15m + 여유) 안(꼭짓점 쪽 0.5→0.3 순으로 시도)·(중앙 옥탑 코어가 있으면) 코어와 떨어짐·9점이 다른 건물 밖일 때만, 실외기는 방과 3.2m 이상 떨어질 때만([T61] 점유 원 검사로 대체)
        if (k === 2 && h >= 9 && hv >= .7) {
          const v = fl(hv * 7) % n, el = EL[0] || 1, ux = (P[2] - P[0]) / el, uz = (P[3] - P[1]) / el, w = 3 + (hv - 0.7) * 3.3;
          for (const f of [0.5, 0.3]) {
            const [qx, qz] = tv(v, f), R = rect4(qx, qz, w / 2, 1.5, ux, uz); // [BLDG-A9] rect4: 같은 모서리 순서·같은 식
            if ([w / 2, 0].every(a => [1.5, 0].every(b => rect4(qx, qz, a, b, ux, uz).every((x, i, A) => i & 1 || insideWithMargin(P, n, x, A[i + 1], 0.3) && !inB(x, A[i + 1], P)))) && (!core || hypot(qx - cx, qz - cz) > 2.6 + bM * 0.16)) { // [BLDG-A5bb] 코어 유무 = 아래 옥탑 코어와 같은 변수(A5ba important: 손 복제 h <= 12가 B41 h ≥ 12와 어긋나 12.0m 동 옥탑방 76개가 코어와 겹침)
              O.push([qx, qz, 2.6]); // [T61]
              box(detB, qx, top, qz, w, 2.4, 3, wc.map(c => min(1, c * 1.15)), ux, uz);
              const D = (cz - qz) * ux > (cx - qx) * uz ? 1 : -1, vx = -uz * D, vz = ux * D, ex = qx + vx * 1.52, ez = qz + vz * 1.52; // 문은 지붕 중심 쪽 긴 면
              wq(detB, ex - ux * 0.45, ez - uz * 0.45, ex + ux * 0.45, ez + uz * 0.45, top, top + 2, vx, vz, 0.1, 0.1, 0.11);
              cb(R, qx, qz, 2.6, top + 2.4);
              break;
            }
          }
        }
        if (hr(23, 29) < ROOFTOP_AC_P) {
          const vj = fl(hr(31, 37) * n);
          const [qx, qz] = tv(vj, 0.7);
          if (insideWithMargin(P, n, qx, qz, 0.8) && !inR(qx, qz, 0.45, P) && fr(qx, qz, 0.6)) box(detB, qx, top, qz, 0.9, 0.65, 0.45, AC_COL); // [T61] 점유 원(옥탑방·물탱크·코어) 밖일 때만, O.push(길이>0)는 늘 참
        }
        // [T61] 옥상 화분 줄·고무 대야 텃밭·평상(절차적 추정 — 실측 아님): 다세대 약 20%의 지붕 변 하나를 따라 0.9m 안쪽에 1.1m 간격 최대 5개 녹색 화분(4번째는 붉은 고무 대야, 삼각형 예산),
        //   그중 절반은 그 변 가운데 2.4m 안쪽에 평상(1.8×1.2×0.45m). detB·충돌체 없음. 각 소품은 지붕 변에서 자기 반경+0.25m 안(파라펫 여유)·다른 건물 밖(±r 3×3점)·점유 원 O 밖일 때만
      }
    }

    let ridge;
    // [BLDG-C25·C26b] 기와: 처마선 Q(OBB 0.6m 밖, 벽 위 −0.18m)에서 용마루(top + 0.6·gB)까지 T44 모임 4면, 경사면만 기와 텍스처 + 같은 면 뒷면(처마 밑면, 지붕색 ×0.65·텍스처 없음 — 거리에서 올려다볼 때 지붕 속 비침 방지).
    //   벽선 위 지붕 높이 = top + 0.13~0.16m(벽이 지붕을 뚫지 않음). 충돌·착지는 T44 ridge 경로(slopeTop: 용마루 top + hipRise에서 처마선까지 직선 — 처마가 벽 밖이라 벽선에서 실제 면보다 0.15m 안팎 높음)
    const Q = gw ? rect4((a0 + gA) * ax - (w0 + gB) * az, (a0 + gA) * az + (w0 + gB) * ax, gA + .6, gB + .6, ax, az) : P;
    if (gw) hipRise = gB * .6;
    if (hipRise) {
      // [T44] 모임지붕: 용마루는 장축 방향, 양끝은 45° 내림(평면상) — 4면(사다리꼴 2 + 삼각 2)
      const s0 = !gw && EL[0] < EL[1]; // 장변 시작 꼭짓점
      const [ax, az, bx, bz, qx, qz, dx2, dz2] = [0, 1, 2, 3].flatMap(i => [Q[(s0 + i) % 4 * 2], Q[(s0 + i) % 4 * 2 + 1]]), yb = top - gw * .18; // [BLDG-C25·C26b] 기와는 처마선 Q·밑변 높이 yb(rect4 첫 변이 장변이라 s0=0)
      const Lx = bx - ax, Lz = bz - az, LL = hypot(Lx, Lz), ux = Lx / LL, uz = Lz / LL;
      const W = hypot(qx - bx, qz - bz), run = W * 0.5, ins = gable ? 0 : min(run, LL * 0.5 - 0.1); // [B47] 출력 동일 축약: run을 ins 계산에 재사용(아래 별도 선언 제거)
      const mx = (ax + bx + qx + dx2) * 0.25, mz = (az + bz + qz + dz2) * 0.25, ry = top + hipRise;
      // [BLDG-A5bv] 병합: main 박공 용마루 끝 = 양 끝벽 중점(거의 직사각형 풋프린트에서도 박공 꼭대기가 끝벽 안) + 통합본 hl 축약
      const hl = LL * 0.5 - ins, r1x = gable ? (ax + dx2) * 0.5 : mx - ux * hl, r1z = gable ? (az + dz2) * 0.5 : mz - uz * hl, r2x = gable ? (bx + qx) * 0.5 : mx + ux * hl, r2z = gable ? (bz + qz) * 0.5 : mz + uz * hl; // [B44] 출력 동일 축약: 반 용마루 길이 hl 공통
      ridge = [r1x, r1z, r2x, r2z, hipRise, run, ins]; // [T49·T52] 충돌: 장변 경사(용마루 수직 거리/run)·끝면 경사(용마루 끝 너머 거리/ins) 중 큰 쪽 — 평면 지붕면과 일치
      const hc = gable ? GABLE_COL[r * 2 | 0] : rc;
      const face = (pts, wall, f = 1) => { // [ex,ez]: 밑변(pts 0→1)의 바깥 수평 법선, wall: [T48] 수직 박공벽(외벽색) · [BLDG-C26b] f=−1 뒷면(처마 밑면)
        const [x0e, , z0e] = pts[0], [x1e, , z1e] = pts[1];
        let ex = z1e - z0e, ez = -(x1e - x0e); const l = hypot(ex, ez); ex /= l; ez /= l; if (((x0e + x1e) * 0.5 - mx) * ex + ((z0e + z1e) * 0.5 - mz) * ez < 0) { ex = -ex; ez = -ez; }
        const nl = hypot(ex * hipRise, run, ez * hipRise) * f, fy = run / nl;
        const [fnx, fny, fnz, c, sh] = wall ? [ex, 0, ez, wc, 1] : [ex * hipRise / nl, fy, ez * hipRise / nl, hc, 0.82 + 0.18 * fy];
        quad(wallB, pts, fnx, fny, fnz, ...c.map(v => v * sh), gw && f > 0 ? -noWallDetail : undefined); // [BLDG-C25] 기와 경사면만 기와 텍스처(R01)
        gw && f > 0 && face(pts, 0, -1);
      };
      face([[ax, yb, az], [bx, yb, bz], [r2x, ry, r2z], [r1x, ry, r1z]]);
      face([[qx, yb, qz], [dx2, yb, dz2], [r1x, ry, r1z], [r2x, ry, r2z]]);
      face([[bx, yb, bz], [qx, yb, qz], [r2x, ry, r2z]], gable);
      face([[dx2, yb, dz2], [ax, yb, az], [r1x, ry, r1z]], gable);
    }


    if (isNear) {
      coll.push({ pts: P, x0, z0, x1, z1, top: top + hipRise, ridge, k, gw, proceduralFacade, pil: piloti, win: win * rows }); // [BLDG-A5i] k: 건물 용도(메인 스레드 소품 배치용) · [BLDG-C33] gw: 한옥 기와지붕(main.js 한옥 지붕 밟기) · [FUN-11] pil · [FUN-06] win · [T51] proceduralFacade
    }
  }

  // [BLDG-C] 지연 배치 검사: 검사점이 어느 건물 풋프린트(소유 건물 포함) 안이면 생략 — Y(파라펫 윗면)가 있으면 그보다 높은 건물만. 건물 충돌체 25m 격자 색인(보조 띠 bx 제외)
  const GI = grid25(); // [통합] 공용 25m 격자 재사용 · [BLDG-C7] 옥상 부속 포함, 파라펫보다 높은 것만
  for (const b of coll) GI.add(b.x0, b.z0, b.x1, b.z1, b);
  for (const [T, f, Y] of DQ) if (!T.some(([x, z]) => GI.at(x, z).some(b => b.top > Y && pointInPoly(x, z, b.pts)))) f();

  // ── 길 · 노면 표시 ──
  // [M5B-2] 회전교차로(단일·다중 일방 루프) 탐지 & 중앙 교통섬
  const rbtSeen = new Set(), rbts = [], rk = (x, z) => round(x * 0.5) + ',' + round(z * 0.5);
  const tryRbt = (pts, list) => {
    const n = pts.length, w = max(...list.map(r => r.w));
    if (n < 6) return;
    let cx = 0, cz = 0, rMin = Infinity, rMax = 0, rSum = 0;
    for (const p of pts) { cx += p[0]; cz += p[1]; }
    cx /= n; cz /= n;
    for (const p of pts) { const d = hypot(p[0] - cx, p[1] - cz); if (d < rMin) rMin = d; if (d > rMax) rMax = d; rSum += d; }
    const rAvg = rSum / n, inR = rAvg - w * 0.5;
    if (rAvg < 7 || rAvg > 55 || rMin / (rMax || 1) < 0.72) return;
    for (const r of list) { r.t = [cx, cz]; rbtSeen.add(r); }
    rbts.push([cx, cz, rAvg + w * 0.5 + 2.0]);
    if (isNear && inR >= 2.2 && !coll.some(b => cx + inR + 1.2 >= b.x0 && cx - inR - 1.2 <= b.x1 && cz + inR + 1.2 >= b.z0 && cz - inR - 1.2 <= b.z1))
      rbtIsland(roadB, cx, cz, inR, ROAD_Y[0] + 0.02);
  };
  const oe = isNear ? new Map() : null;
  for (const r of ways) {
    const P = r.pts, n = P.length;
    if (r.b || n < 2) continue;
    if (r.c <= 5 && n >= 6 && hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < 20) { tryRbt(P, [r]); if (r.t) continue; }
    if (oe && r.c <= 4 && r.o) {
      const k0 = rk(P[0][0], P[0][1]), k1 = rk(P[n - 1][0], P[n - 1][1]);
      if (k0 !== k1) (oe.get(k0) || oe.set(k0, []).get(k0)).push({ r, k1 });
    }
  }
  if (oe) for (const [sk, edges] of oe) for (const e0 of edges) {
    if (rbtSeen.has(e0.r)) continue;
    const st = [[e0]]; let steps = 0;
    while (st.length && ++steps < 400) {
      const cur = st.pop(), last = cur[cur.length - 1];
      if (last.k1 === sk && cur.length >= 2) {
        tryRbt(cur.flatMap(e => e.r.pts.slice(0, -1)), cur.map(e => e.r));
        if (rbtSeen.has(e0.r)) break;
        continue;
      }
      if (cur.length < 12) for (const nx of oe.get(last.k1) || [])
        if (!rbtSeen.has(nx.r) && !cur.some(x => x.r === nx.r)) st.push([...cur, nx]);
    }
  }

  // [M5B-2] 육상 고가도로 연속성 맵 (한강 교량은 hanriver.js 전담 → bridgeSurfaceAt 제외)
  const bk = (x, z) => round(x * 0.25) + ',' + round(z * 0.25);
  const brEnds = new Map();
  const isLandBr = r => r.b && r.c <= 5 && r.pts.length > 1 && !hitHan(...r.pts[r.pts.length >> 1], 0, 12);
  for (const r of ways) if (isLandBr(r)) for (const p of [r.pts[0], r.pts[r.pts.length - 1]]) {
    const k = bk(p[0], p[1]); brEnds.set(k, (brEnds.get(k) || 0) + 1);
  }

  // [Push6] 지상 도로 교차로·보도 절단 판정 (단일 gndG/bldgG 공간 인덱스 공유, 추가 DC 0)
  const bldgG = new Map();
  if (isNear) for (const b of coll) for (let o = 0; o < b.pts.length; o += b.in ? 8 : 1 / 0) addGrid(bldgG, GS, b.x0, b.z0, b.x1, b.z1, 1.5, b.in ? { ...b, pts: b.pts.slice(o, o + 8) } : b); // [BLDG-A35b] 묶인 파라펫 띠는 사각형마다(hitsBldg의 pointInPoly가 예전 띠 하나씩과 같게 — bbox는 같은 건물 띠끼리 같음)
  const hitsBldg = (x, z, pad = 0.2) => {
    for (const b of bldgG.get(gKey(x, z, GS)) || [])
      if (x >= b.x0 - pad && x <= b.x1 + pad && z >= b.z0 - pad && z <= b.z1 + pad && pointInPoly(x, z, b.pts)) return true;
    return false;
  };
  const junctions = [];
  const hitsOther = (x, z, pad, skipWi) => {
    for (const s of gndG.get(gKey(x, z, GS)) || [])
      if (!s[9] && s[8] <= 4 && s[7] !== skipWi && segDist(x, z, s[0], s[1], s[2], s[3]) < s[4] + pad) return true;
    return false;
  };
  const jAt = (x, z, wi, ux, uz) => {
    let d = 18;
    for (const [rx, rz, rr] of rbts) d = min(d, hypot(rx - x, rz - z) - rr);
    for (const s of gndG.get(gKey(x, z, GS)) || []) {
      if (s[9] || s[8] > 4 || s[7] === wi) continue;
      const sd = segDist(x, z, s[0], s[1], s[2], s[3]);
      if (abs(ux * s[5] + uz * s[6]) < 0.85) d = min(d, sd - (s[4] + 1.5));
      else if (_st > 0.02 && _st < 0.98 && sd < s[4] + 1.2) d = min(d, (sd - s[4]) * 4);
    }
    return d;
  };
  if (isNear) {
    const nk = (x, z) => round(x * 2) + ',' + round(z * 2), node = new Map();
    ways.forEach((r, wi) => {
      if (r.c <= 4 && !r.b && !r.t) r.pts.forEach((p, i) => {
        const k = nk(p[0], p[1]);
        (node.get(k) || node.set(k, { x: p[0], z: p[1], arms: [] }).get(k)).arms.push({ wi, i });
      });
    });
    for (const o of node.values()) {
      const dirs = []; let maxHW = 0;
      for (const { wi, i } of o.arms) {
        const P = ways[wi].pts, hw = ways[wi].w * 0.5;
        if (hw > maxHW) maxHW = hw;
        for (const d of [-1, 1]) {
          const k = i + d; if (k < 0 || k >= P.length) continue;
          const dx = P[k][0] - o.x, dz = P[k][1] - o.z, L = hypot(dx, dz) || 1;
          dirs.push([dx / L, dz / L, wi, hw]);
        }
      }
      let minDot = 1;
      for (let a = 0; a < dirs.length; a++) for (let b = a + 1; b < dirs.length; b++)
        minDot = min(minDot, abs(dirs[a][0] * dirs[b][0] + dirs[a][1] * dirs[b][1]));
      if (minDot < 0.85 && (dirs.length >= 3 || o.arms.length >= 2)) {
        o.dirs = dirs; o.maxHW = maxHW; junctions.push(o);
      }
    }
  }
  const onGround = isNear ? (x, z, pad) => hitsOther(x, z, pad, -1) : null;

  const roadStep = isNear ? 3 : 12;
  const sm = t => (t = max(0, min(1, t)), t * t * (3 - 2 * t));
  for (let wi = 0; wi < ways.length; wi++) {
    const r = ways[wi];
    if (!isNear && r.c > 2 && r.c !== 8) continue;
    const c = r.c, w = r.w, pts = r.pts, P = [pts[0]];
    let wayLen = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], segL = hypot(bx - ax, bz - az);
      wayLen += segL;
      const m = max(1, ceil(segL / (r.t ? 2.2 : roadStep)));
      if (r.t && m > 1) {
        const [rcx, rcz] = r.t, a0 = Math.atan2(az - rcz, ax - rcx), r0 = hypot(ax - rcx, az - rcz), r1 = hypot(bx - rcx, bz - rcz);
        let da = Math.atan2(bz - rcz, bx - rcx) - a0;
        if (da > Math.PI) da -= 6.283185; else if (da < -Math.PI) da += 6.283185;
        for (let k = 1; k <= m; k++) { const t = k / m, ang = a0 + da * t, rad = r0 + (r1 - r0) * t; P.push([rcx + Mcos(ang) * rad, rcz + Msin(ang) * rad]); }
      } else for (let k = 1; k <= m; k++) P.push([ax + (bx - ax) * k / m, az + (bz - az) * k / m]);
    }
    if (P.length < 2) continue;
    const assemblyWalk = ch.tx === -12 && ch.tz === 7 && c === 7 && pts.every(([x, z]) => x >= -5545 && x <= -5503 && z >= 3886 && z <= 3901);
    const rCol = lin(ROAD_COL[assemblyWalk ? 6 : c]);
    const rFlg = (r.o ? 1 : 0) | (((r.u && c > 0) || (c === 1 && w >= 17.5 && !r.b && !r.t)) ? 2 : 0) | (r.t ? 4 : 0) | ((c === 0 || r.b) ? 8 : 0);
    const rCode = (c <= 4 && w >= 5) ? (max(10, min(200, round(w * 5))) * 16 + rFlg) : 0;
    const ry = r.y = r.t ? ROAD_Y[0] + 0.02 : ROAD_Y[c] + (c <= 5 ? min(0.0025, wayLen * 0.00003) + ((wi * 7) & 15) * 0.00035 : 0);

    if (isLandBr(r)) {
      let tot = 0; const dist = [0];
      for (let i = 1; i < P.length; i++) dist.push(tot += sl(P, i));
      const cont = p => p[0] < hcx0 + 22 || p[0] > hcx0 + 478 || p[1] < hcz0 + 22 || p[1] > hcz0 + 478 || (brEnds.get(bk(p[0], p[1])) || 0) >= 2;
      const c0 = cont(P[0]), c1 = cont(P[P.length - 1]);
      if (tot >= 22 || c0 || c1) {
        const deckH = c === 0 ? 7.8 : c <= 2 ? 6.8 : 5.8, rampL = min(42, tot * 0.36), g = P.map(([x, z]) => heightAt(x, z));
        for (let pass = 0; pass < 2; pass++) for (let i = 1; i + 1 < g.length; i++) g[i] = 0.25 * g[i - 1] + 0.5 * g[i] + 0.25 * g[i + 1];
        const ys = P.map((_, i) => g[i] + ROAD_Y[c] + deckH * min(c0 ? 1 : sm(dist[i] / rampL), c1 ? 1 : sm((tot - dist[i]) / rampL)));
        ribbon(roadB, P, w, ys, rCol, 0, 0.2, rCode, true);
        buildViaduct(roadB, P, ys, w, c, isNear, onGround);
        continue;
      }
    }

    if (isNear && c <= 4 && !r.b && !r.t) {
      const norms = P.map((_, i) => segN(P, i));
      const jc = P.map(([px, pz], i) => jAt(px, pz, wi, norms[i][1], -norms[i][0]));
      const jFn = rCode ? (ex, ez, i) => max(0, min(1, (min(jc[i], jAt(ex, ez, wi, norms[i][1], -norms[i][0])) + 6) / 24)) : null;
      ribbon(roadB, P, w, ry, rCol, 0, 0.2, rCode, true, jFn);
      const swFull = c <= 1 ? 4 : c <= 3 ? 3 : 1.8, hw = w * 0.5, runs = [];
      for (const s of [1, -1]) {
        let q = [], qLen = 0, qW = 0;
        const flush = () => {
          if (q.length > 1 && qLen >= 3) {
            ribbon(roadB, q, qW, ry + 0.13, SIDE, s * (hw + qW * 0.5), s, 1, true);
            extrude(roadB, q, ry, s > 0 ? [[hw, -0.02], [hw + 0.04, 0.13], [hw + 0.24, 0.135]] : [[-hw - 0.24, 0.135], [-hw - 0.04, 0.13], [-hw, -0.02]], CURB);
            if ((c === 1 || c === 2) && s > 0 && qW === swFull) runs.push(q);
          }
          q = []; qLen = 0; qW = 0;
        };
        for (let i = 0; i < P.length; i++) {
          const [px, pz] = P[i], [nx, nz] = norms[i], ux = nz, uz = -nx;
          const pt = d => [px + nx * s * d, pz + nz * s * d];
          const [cx, cz] = pt(hw + 0.35);
          let wOk = 0;
          if (jc[i] >= 1 && !hitsOther(cx, cz, 0.15, wi)) {
            const cands = swFull > 1.8 ? [swFull, 1.8] : [swFull];
            for (const sw of cands) {
              const [mx, mz] = pt(hw + sw * 0.5), [ox, oz] = pt(hw + sw);
              if (!hitsOther(mx, mz, 0.35, wi) && !hitsOther(ox, oz, 0.35, wi) && jAt(mx, mz, wi, ux, uz) >= 0.5 && jAt(ox, oz, wi, ux, uz) >= 0.5 && !hitsBldg(ox, oz)) {
                wOk = sw; break;
              }
            }
          }
          if (wOk > 0) {
            if (qW && qW !== wOk) flush();
            qW = wOk;
            if (q.length) qLen += hypot(px - q[q.length - 1][0], pz - q[q.length - 1][1]);
            q.push(P[i]);
          } else flush();
        }
        flush();
      }
      if (runs.length) r.s = runs;
    } else ribbon(c === 8 ? waterB : roadB, P, w, ry, rCol, 0, c === 8 ? 0 : 0.2, (isNear || c <= 2) ? rCode : 0, c !== 8);
  }

  // [M5B-2 + Push6] 교차로 횡단보도·정지선·방향 화살표 데칼 (지형 추종 4×3 분할 그리드, 0 추가 DC)
  if (isNear) for (const j of junctions) for (const { wi, i } of j.arms) {
    const r = ways[wi]; if (r.w < 6 || r.b || r.t) continue;
    for (const dir of [-1, 1]) {
      const k = i + dir; if (k < 0 || k >= r.pts.length) continue;
      let dx = r.pts[k][0] - j.x, dz = r.pts[k][1] - j.z;
      const len = hypot(dx, dz); dx /= len || 1; dz /= len || 1;
      let chW = 0;
      for (const [vx, vz, wj, hwj] of j.dirs) if (wj !== wi && abs(dx * vx + dz * vz) < 0.85 && hwj > chW) chW = hwj;
      const at = max(5.5, min(22, (chW || j.maxHW * 0.6) + 1.5)) + 0.5, dLen = min(12.2, len - at - 1);
      if (dLen < 3.6) continue;
      const rx = dz, rz = -dx, hw = r.w * 0.5, dy = (r.y || ROAD_Y[r.c]) + 0.022;
      const p0x = j.x + dx * at, p0z = j.z + dz * at, mx = p0x + dx * 1.8, mz = p0z + dz * 1.8;
      if (hitsOther(mx, mz, 0.4, wi) || jAt(mx, mz, wi, dx, dz) < 0.2) continue;
      const ha = (!r.o || dir < 0) && dLen >= 6 && jAt(p0x + dx * 7.5, p0z + dz * 7.5, wi, dx, dz) >= 4.0 ? 1 : 0;
      const nxC = hw > 7 ? 4 : 2, nzC = 3, owF = r.o ? 1 : 0, base = roadB.p.length / 3;
      for (let iz = 0; iz <= nzC; iz++) {
        const wv = dLen * iz / nzC;
        for (let ix = 0; ix <= nxC; ix++) {
          const u = -hw + 2 * hw * ix / nxC;
          const vx = p0x + dx * wv + rx * u, vz = p0z + dz * wv + rz * u;
          roadB.v(vx, heightAt(vx, vz) + dy, vz, 0, 1, 0, hw / 30, owF, ha, u, wv, 2);
        }
      }
      const stC = nxC + 1;
      for (let iz = 0; iz < nzC; iz++) for (let ix = 0; ix < nxC; ix++) {
        const a = base + iz * stC + ix, b = a + 1, c2 = a + stC, d = c2 + 1;
        roadB.tri(a, b, d, 0, 1, 0); roadB.tri(a, d, c2, 0, 1, 0);
      }
    }
  }

  // ── 나무 (Near LOD, 청크 범위 내 10m 격자 샘플링) ──
  const trees0 = [], trees1 = [];
  if (isNear && (activeTiles.length || OV)) {
    const cell = G ? (G.cell || 10) : 10;
    const cx0 = ch.tx * CHUNK_SIZE, cz0 = ch.tz * CHUNK_SIZE;
    const gX0 = G ? G.x0 : cx0, gZ0 = G ? G.z0 : cz0;
    const gNx = G ? G.nx : ceil(CHUNK_SIZE / cell);
    const gNz = G ? G.nz : ceil(CHUNK_SIZE / cell);
    const rg = (c0, g0, gn) => [max(0, fl((c0 - g0) / cell)), min(gn - 1, fl((c0 + CHUNK_SIZE - g0) / cell))];
    const [i0, i1] = rg(cx0, gX0, gNx), [j0, j1] = rg(cz0, gZ0, gNz);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const gx = gX0 + i * cell, gz = gZ0 + j * cell;
      const cv = coverAt(gx, gz);
      const r = rnd(i, j);
      if (!(r < [0, 0.36, 0.12, 0, 0, 0.05][cv])) continue; // 피복별 나무 확률(숲 36%·초지 12%·5번 5%, 나머지·범위 밖 0)
      const x = gx + (rnd(j, i) - 0.5) * 9;
      const z = gz + (rnd(i + 7, j) - 0.5) * 9;
      if (x < cx0 || x >= cx0 + CHUNK_SIZE || z < cz0 || z >= cz0 + CHUNK_SIZE) continue;
      if (inLandmarkPlaza(x, z) || onRoad(x, z, 2) || hitsBldg(x, z, 1.5)) continue;
      const y = heightAt(x, z);
      if (y > 560 && rnd(i, j + 3) < 0.6) continue;
      const arr = (cv === 1 && rnd(i + 1, j) < 0.55) ? trees0 : trees1;
      arr.push(x, y, z, cv === 1 ? 10 + rnd(i, j + 1) * 8 : 6.5 + rnd(i, j + 1) * 5, rnd(i + 2, j) * 6.28);
    }
  }

  const transfers = [];
  let trees0Mats = null, trees1Mats = null, treeBs = null;
  if (trees0.length + trees1.length > 0) {
    let tx0 = Infinity, ty0 = Infinity, tz0 = Infinity, tx1 = -Infinity, ty1 = -Infinity, tz1 = -Infinity;
    const fillKind = src => {
      const count = src.length / 5;
      if (!count) return null;
      const mats = new Float32Array(count * 16);
      for (let k = 0; k < count; k++) {
        const o = k * 5, x = src[o], y = src[o + 1], z = src[o + 2], h = src[o + 3], rot = src[o + 4];
        const c = Mcos(rot) * h, sn = Msin(rot) * h, m = k * 16, pad = h * 0.65 + 2;
        mats[m] = c; mats[m + 2] = -sn; mats[m + 5] = h; mats[m + 8] = sn; mats[m + 10] = c;
        mats[m + 12] = x; mats[m + 13] = y; mats[m + 14] = z; mats[m + 15] = 1;
        tx0 = min(tx0, x - pad); tx1 = max(tx1, x + pad);
        ty0 = min(ty0, y - h * 0.15); ty1 = max(ty1, y + h + 2);
        tz0 = min(tz0, z - pad); tz1 = max(tz1, z + pad);
      }
      transfers.push(mats.buffer);
      return mats;
    };
    trees0Mats = fillKind(trees0); trees1Mats = fillKind(trees1);
    const cx = (tx0 + tx1) * 0.5, cy = (ty0 + ty1) * 0.5, cz = (tz0 + tz1) * 0.5;
    treeBs = [cx, cy, cz, hypot(tx1 - cx, ty1 - cy, tz1 - cz)];
  }

  // 도로 세그먼트 (운전/스폰 스냅용, Near LOD)
  const roadSegs = isNear ? ways.filter(w => w.c <= 7).map(({ c, w, b: bridge, pts, s: sidewalkRuns }) => ({ c, w, bridge, pts, sidewalkRuns })) : null;

  return {
    result: {
      tx: ch.tx, tz: ch.tz, lod,
      wall: wallB.pack(transfers), det: detB.pack(transfers), glass: glassB.pack(transfers),
      shop: shopB.pack(transfers), road: roadB.pack(transfers), water: waterB.pack(transfers),
      line: null, archVeto: veto.length ? veto : null, trees0Mats, trees1Mats, treeBs, coll: isNear ? coll : null, roadSegs,
    },
    transfers,
  };
}

self.onmessage = ({ data: msg }) => {
  if (msg.type === 'init') {
    G = msg.grid;
    if (msg.overview) OV = msg.overview; // 메인 디코드 결과 { cell, x0, z0, nx, nz, heights, cover }
    if (msg.hanBridges) hanBR = msg.hanBridges;
    if (msg.roofPalette) ROOF_PALETTE = msg.roofPalette;
    if (msg.bldgColors) BLDG_COL = msg.bldgColors;
    if (msg.treeClear) LM_TREE_CLEAR = msg.treeClear;
    self.postMessage({ type: 'ready' });
    return;
  }
  const isT = msg.type === 'buildTerrain';
  if (!isT && msg.type !== 'build') return;
  try {
    activeTiles = isT ? [] : [msg.demBuf, ...(msg.extraDemBufs || [])].filter(Boolean).map(decodeTerrainTile);
    const { result, transfers } = isT ? buildTerrainTileMesh(msg.demBuf) : buildChunkMesh(msg.buffer, msg.lod, msg.arch);
    activeTiles = [];
    self.postMessage({ type: isT ? 'builtTerrain' : 'built', id: msg.id, key: msg.key, ...result }, transfers);
  } catch (err) {
    activeTiles = [];
    self.postMessage({ type: 'error', id: msg.id, key: msg.key, message: err.message });
  }
};
