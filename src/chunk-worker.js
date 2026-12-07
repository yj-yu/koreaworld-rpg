// Web Worker: 500m 바이너리 청크 & 1000m 타일형 DEM 오프스레드 지오메트리 빌더 (Zero-copy Transferable · 무의존 경량 코어)
import earcut from './earcut.js';
import {
  CHUNK_SIZE, TERRAIN_TILE_SIZE, decodeChunk, decodeTerrainTile, decodeTerrainOverview,
  BFLAG_FILL, BFLAG_GLASS, RFLAG_BRIDGE, RFLAG_ONEWAY, RFLAG_BUSLANE,
  ROOF_PALETTE, unpackRoofIndex, COVER_COL, groundMottle,
} from './chunk-format.js';
let G = null;
let OV = null;
let activeTile = null;
let hanBR = [];

function setHanBridges(packed) {
  hanBR = (packed || []).map(a => {
    const [, w, x1, z1, ux, uz, sw0, sw1] = a, nx = -uz, nz = ux;
    let s0 = sw0, s1 = sw1;
    for (let i = 8; i + 6 < a.length; i += 7) { if (a[i + 1] < s0) s0 = a[i + 1]; if (a[i + 5] > s1) s1 = a[i + 5]; }
    const hw = w * 0.5 + 80, xs = [], zs = [];
    for (const s of [s0, s1]) for (const o of [-hw, hw]) { xs.push(x1 + ux * s + nx * o); zs.push(z1 + uz * s + nz * o); }
    return { w, x1, z1, ux, uz, nx, nz, sw0, sw1, s0, s1, x0: Math.min(...xs), x1b: Math.max(...xs), z0: Math.min(...zs), z1b: Math.max(...zs) };
  });
}
function bboxTouchesHanBridges(x0, z0, x1, z1) {
  for (const b of hanBR) if (!(x1 < b.x0 || x0 > b.x1b || z1 < b.z0 || z0 > b.z1b)) return true;
  return false;
}
function inHanWater(x, z) {
  for (const b of hanBR) {
    if (x < b.x0 || x > b.x1b || z < b.z0 || z > b.z1b) continue;
    const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz;
    if (s >= b.sw0 - 5 && s <= b.sw1 + 5 && Math.abs(px * b.nx + pz * b.nz) <= b.w * 0.5 + 80) return true;
  }
  return false;
}
function bridgeSurfaceAt(x, z, tol = 12) {
  for (const b of hanBR) {
    if (x < b.x0 || x > b.x1b || z < b.z0 || z > b.z1b) continue;
    const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz;
    if (s >= b.s0 && s <= b.s1 && Math.abs(px * b.nx + pz * b.nz) <= b.w * 0.5 + tol) return 1;
  }
  return null;
}
function splitPolylineOutsideHanWater(pts, step = 8) {
  const runs = []; let run = [];
  const push = (x, z) => { if (inHanWater(x, z)) { if (run.length > 1) runs.push(run); run = []; } else run.push([x, z]); };
  push(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 1; k <= m; k++) push(ax + (bx - ax) * k / m, az + (bz - az) * k / m);
  }
  if (run.length > 1) runs.push(run);
  return runs;
}

function sampleGridHeight(grid, x, z) {
  let fx = (x - grid.x0) / grid.cell;
  let fz = (z - grid.z0) / grid.cell;
  fx = Math.min(Math.max(fx, 0), grid.nx - 1.0001);
  fz = Math.min(Math.max(fz, 0), grid.nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = grid.nx;
  const H = grid.heights;
  const ha = H[j * n + i], hb = H[j * n + i + 1], hc = H[(j + 1) * n + i], hd = H[(j + 1) * n + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
}

function heightAt(x, z) {
  if (activeTile) {
    const fx = (x - activeTile.x0) / activeTile.cell;
    const fz = (z - activeTile.z0) / activeTile.cell;
    if (fx >= 0 && fz >= 0 && fx <= activeTile.n - 1.0001 && fz <= activeTile.n - 1.0001) {
      const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = activeTile.n;
      const H = activeTile.heights;
      const ha = H[j * n + i], hb = H[j * n + i + 1], hc = H[(j + 1) * n + i], hd = H[(j + 1) * n + i + 1];
      return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
    }
  }
  return OV ? sampleGridHeight(OV, x, z) : 0;
}

function coverAt(x, z) {
  if (activeTile) {
    const i = Math.round((x - activeTile.x0) / activeTile.cell);
    const j = Math.round((z - activeTile.z0) / activeTile.cell);
    if (i >= 0 && j >= 0 && i < activeTile.n && j < activeTile.n) {
      return activeTile.cover[j * activeTile.n + i];
    }
  }
  if (!OV) return 0;
  const i = Math.round((x - OV.x0) / OV.cell), j = Math.round((z - OV.z0) / OV.cell);
  return i < 0 || j < 0 || i >= OV.nx || j >= OV.nz ? 0 : OV.cover[j * OV.nx + i];
}

function rnd(a, b) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663), 2654435761);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const _gc = [0, 0, 0];

function buildTerrainTileMesh(demBuf) {
  const tile = decodeTerrainTile(demBuf);
  const { tx, tz, cell, n, halo, heights: H, cover: CV } = tile;
  const steps = Math.round(TERRAIN_TILE_SIZE / cell); // 100
  const baseX = tx * TERRAIN_TILE_SIZE;
  const baseZ = tz * TERRAIN_TILE_SIZE;

  // 세계 DEM 경계 안쪽으로만 클립해 경계 바깥 평평한 선반 방지
  const gX0 = G ? G.x0 : baseX;
  const gZ0 = G ? G.z0 : baseZ;
  const gX1 = G ? G.x0 + (G.nx - 1) * (G.cell || 10) : baseX + TERRAIN_TILE_SIZE;
  const gZ1 = G ? G.z0 + (G.nz - 1) * (G.cell || 10) : baseZ + TERRAIN_TILE_SIZE;

  const iMin = Math.max(0, Math.round((gX0 - baseX) / cell));
  const iMax = Math.min(steps, Math.round((gX1 - baseX) / cell));
  const jMin = Math.max(0, Math.round((gZ0 - baseZ) / cell));
  const jMax = Math.min(steps, Math.round((gZ1 - baseZ) / cell));

  if (iMax <= iMin || jMax <= jMin) {
    return { result: { tx, tz, empty: true }, transfers: [] };
  }

  const w = iMax - iMin;
  const h = jMax - jMin;
  const vCount = (w + 1) * (h + 1);
  const pos = new Float32Array(vCount * 3);
  const norm = new Float32Array(vCount * 3);
  const col = new Float32Array(vCount * 3);

  let k = 0;
  for (let j = jMin; j <= jMax; j++) {
    const lj = j + halo;
    const z = baseZ + j * cell;
    const gj = Math.round(z / cell);
    for (let i = iMin; i <= iMax; i++, k++) {
      const li = i + halo;
      const x = baseX + i * cell;
      const gi = Math.round(x / cell);
      const q = lj * n + li;
      const y = H[q];

      pos[k * 3] = x;
      pos[k * 3 + 1] = y;
      pos[k * 3 + 2] = z;

      // 2-셀 halo 이웃으로 경계 이음매 없는 중앙차분 노멀 계산
      const hL = H[lj * n + Math.max(0, li - 1)];
      const hR = H[lj * n + Math.min(n - 1, li + 1)];
      const hU = H[Math.max(0, lj - 1) * n + li];
      const hD = H[Math.min(n - 1, lj + 1) * n + li];
      const ddx = (hR - hL) / (2 * cell);
      const ddz = (hD - hU) / (2 * cell);
      const invLen = 1 / Math.hypot(-ddx, 1, -ddz);
      norm[k * 3] = -ddx * invLen;
      norm[k * 3 + 1] = invLen;
      norm[k * 3 + 2] = -ddz * invLen;

      const cv = CV[q];
      const c = COVER_COL[cv] || COVER_COL[0];
      const slope = Math.hypot(hR - hL, hD - hU) / (2 * cell);
      const rock = cv === 1 ? Math.max(0, Math.min(1, (slope - 0.55) * 2.2 + (y - 450) / 300)) : 0;
      const jit = 0.92 + rnd(gi, gj) * 0.16;
      _gc[0] = c[0]; _gc[1] = c[1]; _gc[2] = c[2];
      groundMottle(cv, x, z, _gc);
      col[k * 3] = (_gc[0] * (1 - rock) + 0.58 * rock) * jit;
      col[k * 3 + 1] = (_gc[1] * (1 - rock) + 0.58 * rock) * jit;
      col[k * 3 + 2] = (_gc[2] * (1 - rock) + 0.58 * rock) * jit;
    }
  }

  const idx = new Uint16Array(w * h * 6);
  let p = 0;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const a = j * (w + 1) + i;
      const b = a + 1;
      const c = a + w + 1;
      const d = c + 1;
      idx[p++] = a; idx[p++] = c; idx[p++] = b;
      idx[p++] = b; idx[p++] = c; idx[p++] = d;
    }
  }

  const bs = computePosBoundingSphere(pos);
  return {
    result: { tx, tz, empty: false, pos, norm, col, idx, bs },
    transfers: [pos.buffer, norm.buffer, col.buffer, idx.buffer],
  };
}

function computePosBoundingSphere(pos) {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity;
  let x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let k = 0; k < pos.length; k += 3) {
    const x = pos[k], y = pos[k + 1], z = pos[k + 2];
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
    if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  if (x0 > x1) return [0, 0, 0, 0];
  const cx = (x0 + x1) * 0.5, cy = (y0 + y1) * 0.5, cz = (z0 + z1) * 0.5;
  let maxR2 = 0;
  for (let k = 0; k < pos.length; k += 3) {
    const dx = pos[k] - cx, dy = pos[k + 1] - cy, dz = pos[k + 2] - cz;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > maxR2) maxR2 = d2;
  }
  return [cx, cy, cz, Math.sqrt(maxR2)];
}

class GeoBuf {
  constructor(defaultDetail) {
    this.p = []; this.n = []; this.c = []; this.uv = []; this.i = [];
    this.detail = defaultDetail === undefined ? null : [];
    this.defaultDetail = defaultDetail;
  }
  v(x, y, z, nx, ny, nz, r, g, b, u, w, detail = this.defaultDetail) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(r, g, b); this.uv.push(u, w);
    this.detail?.push(detail);
    return (this.p.length / 3) - 1;
  }
  tri(a, b, c, nx, ny, nz) {
    const P = this.p;
    const ax = P[b * 3] - P[a * 3], ay = P[b * 3 + 1] - P[a * 3 + 1], az = P[b * 3 + 2] - P[a * 3 + 2];
    const bx = P[c * 3] - P[a * 3], by = P[c * 3 + 1] - P[a * 3 + 1], bz = P[c * 3 + 2] - P[a * 3 + 2];
    const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
    if (cx * nx + cy * ny + cz * nz < 0) this.i.push(a, c, b); else this.i.push(a, b, c);
  }
  pack(transfers) {
    if (!this.i.length) return null;
    const pos = new Float32Array(this.p);
    const norm = new Float32Array(this.n);
    const col = new Float32Array(this.c);
    const uv = new Float32Array(this.uv);
    const idx = new Uint32Array(this.i);
    const bs = computePosBoundingSphere(pos);
    transfers.push(pos.buffer, norm.buffer, col.buffer, uv.buffer, idx.buffer);
    const detail = this.detail && new Float32Array(this.detail);
    if (detail) transfers.push(detail.buffer);
    return { pos, norm, col, uv, idx, bs, detail };
  }
}

const lin = c => c.map(v => Math.pow(v, 2.2));
const GLASS = [[0.62, 0.74, 0.86], [0.55, 0.70, 0.74], [0.50, 0.54, 0.60], [0.78, 0.82, 0.86], [0.42, 0.56, 0.72]];
const SIGN = [[0.85, 0.18, 0.16], [0.16, 0.38, 0.78], [0.12, 0.58, 0.32], [0.95, 0.72, 0.10], [0.95, 0.45, 0.12], [0.92, 0.92, 0.92], [0.55, 0.22, 0.55]];
const SHOP_H = 4.2;
const WALL = {
  0: [[0.84, 0.82, 0.78], [0.76, 0.72, 0.66], [0.88, 0.86, 0.82]],
  1: [[0.94, 0.93, 0.89], [0.90, 0.89, 0.86], [0.91, 0.88, 0.82], [0.86, 0.88, 0.90]],
  2: [[0.72, 0.48, 0.39], [0.79, 0.60, 0.48], [0.84, 0.78, 0.69], [0.89, 0.86, 0.80], [0.68, 0.54, 0.47], [0.80, 0.72, 0.62], [0.72, 0.48, 0.39], [0.62, 0.4, 0.33], [0.68, 0.54, 0.47]], // [T53] 적갈 벽돌 톤 비중 상향(절차적 추정색)
  3: [[0.74, 0.78, 0.82], [0.84, 0.84, 0.84], [0.66, 0.72, 0.78], [0.88, 0.84, 0.77]],
  4: [[0.72, 0.52, 0.44], [0.82, 0.80, 0.76], [0.76, 0.72, 0.66]],
  5: [[0.88, 0.86, 0.82], [0.74, 0.53, 0.44]],
  6: [[0.70, 0.74, 0.78], [0.78, 0.76, 0.70]],
  7: [[0.86, 0.84, 0.80], [0.78, 0.80, 0.82]],
};
const ROOF = [[0.52, 0.52, 0.52], [0.36, 0.52, 0.42], [0.42, 0.58, 0.48], [0.60, 0.58, 0.55]];
const ROAD_COL = [[0.36, 0.37, 0.39], [0.38, 0.39, 0.41], [0.40, 0.41, 0.43], [0.43, 0.44, 0.46], [0.48, 0.48, 0.49], [0.52, 0.51, 0.50], [0.62, 0.58, 0.54], [0.55, 0.45, 0.33], [0.22, 0.38, 0.48]];
const ROAD_Y = [0.34, 0.32, 0.30, 0.28, 0.24, 0.22, 0.16, 0.14, 0.12];
const SIDE = lin([0.66, 0.63, 0.60]);
const CURB = lin([0.74, 0.73, 0.70]);
const CONC = lin([0.58, 0.58, 0.56]);
const BARR = lin([0.58, 0.70, 0.78]);
const TURF = lin([0.28, 0.42, 0.24]);

const LM_TREE_CLEAR = [
  [37.5755, 126.9769, 105], // 광화문 · 월대 · 광화문광장
  [37.5861, 126.9748, 110], // 청와대 본관 · 대정원
  [37.5660, 126.9779, 115], // 서울시청 · 서울도서관 · 서울광장
  [37.5664, 127.0090, 115], // DDP · 동대문역사문화공원 광장
  [37.5112, 127.0606, 135], // 코엑스 · 트레이드타워 광장
  [37.5512, 126.9882, 58],  // 남산서울타워 팔각광장
  [37.5553, 126.9712, 100], // 서울역 · 문화역284 광장
  [37.5318, 126.9142, 95],  // 국회의사당 앞마당
  [37.5125, 127.1025, 85],  // 롯데월드타워 광장
  [37.5159, 127.0728, 130], // 잠실주경기장
  [37.5683, 126.8973, 130], // 서울월드컵경기장
  [37.4791, 127.0118, 65],  // 예술의전당 오페라하우스
  [37.55998, 126.97530, 40], // A01 숭례문 석축·복원 성곽 날개
  [37.571153, 127.009639, 30], // A01 흥인지문 석축·옹성
  [37.572402, 126.959533, 22], // A02 독립문 광장·영은문 주초
  [37.498196, 126.867048, 120], // A03 고척스카이돔 외곽·기단
  [37.518302, 127.115351, 42], // A04 세계평화의문 날개·통로·성화대
  [37.565032, 126.976549, 14], // A09 대한문 기단·계단
  [37.527129, 126.875451, 30], [37.527277, 126.874648, 30], [37.526547, 126.874457, 30], // A07 하이페리온 A·B·C 포디움
  [37.56327, 126.98731, 30], [37.563566, 126.987093, 12], // A08 명동대성당 본당 · 정면 계단
  [37.566359, 126.97424, 36], [37.56589, 126.974222, 27], // A09 석조전 · 분수 정원
  [37.566364, 126.973742, 13], [37.566130, 126.973758, 13], [37.565896, 126.973763, 13], [37.565661, 126.973757, 13], // A09 덕수궁미술관(서관)
  [37.549394, 127.076324, 22], // A10 서울어린이대공원 정문 아치·포장 광장
  // A10 서울숲 보행교 2경간 데크 회랑 (숲 수목 보존 위해 반경 9m 원을 중심선 따라 연쇄)
  [37.544175, 127.036919, 9], [37.544245, 127.037100, 9], [37.544317, 127.037281, 9], [37.544389, 127.037463, 9],
  [37.544461, 127.037644, 9], [37.544527, 127.037814, 9], [37.544645, 127.038324, 9], [37.544724, 127.038517, 9],
  [37.569385, 126.835026, 54], // A05 서울식물원 온실 지붕 테(지름 100m)·기단
  [37.6202029, 127.0386539, 26], [37.6204192, 127.0387785, 11], // A06 북서울꿈의숲 전망대 기단·캔틸레버 / 경사 엘리베이터·승강장
  [37.5838, 127.0575, 175], // 서울시립대 중앙 캠퍼스·도로
  [37.6322, 127.0785, 175], // 서울과학기술대 중앙 캠퍼스·붕어방
  [37.5195, 127.1311, 125], // 한국체대 본관·기념탑
  [37.4602, 126.9522, 220], // 서울대 아크로폴리스·중앙도서관
].map(([lat, lon, r]) => [
  (lon - 126.9780) * (111320 * Math.cos(37.5665 * Math.PI / 180)),
  -(lat - 37.5665) * 110950,
  r * r,
]);

function inLandmarkPlaza(x, z) {
  for (let k = 0; k < LM_TREE_CLEAR.length; k++) {
    const c = LM_TREE_CLEAR[k];
    const dx = x - c[0], dz = z - c[1];
    if (dx * dx + dz * dz < c[2]) return true;
  }
  return false;
}

// [T47] 단색 세로 사각면: (xa,za)→(xb,zb) 변을 y0~y1로 세움, 무창 텍셀(0.06). d 생략 시 버퍼 기본 detail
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
    wq(B, X(la, lb), Z(la, lb), X(ma, mb), Z(ma, mb), y, y1, nx, nz, c[0], c[1], c[2], det);
  }
  const cap = (cy, ny, f) => {
    const g = c.map(v => v * f);
    const a = B.v(X(-hw, -hd), cy, Z(-hw, -hd), 0, ny, 0, ...g, 0.06, 0.06, det);
    const b = B.v(X(hw, -hd), cy, Z(hw, -hd), 0, ny, 0, ...g, 0.06, 0.06, det);
    const e = B.v(X(hw, hd), cy, Z(hw, hd), 0, ny, 0, ...g, 0.06, 0.06, det);
    const q = B.v(X(-hw, hd), cy, Z(-hw, hd), 0, ny, 0, ...g, 0.06, 0.06, det);
    B.tri(a, b, e, 0, ny, 0); B.tri(a, e, q, 0, ny, 0);
  };
  cap(y1, 1, 0.8);
  if (det < 0) cap(y, -1, 0.56);
}

// [T33] 점 (x,z)가 다각형 안이고 모든 변에서 m 이상 떨어져 있는지
function insideWithMargin(P, n, x, z, m) {
  let inside = false, m2 = m * m;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    const dx = xj - xi, dz = zj - zi, L = dx * dx + dz * dz;
    const t = L ? Math.max(0, Math.min(1, ((x - xi) * dx + (z - zi) * dz) / L)) : 0;
    const ex = xi + t * dx - x, ez = zi + t * dz - z;
    if (ex * ex + ez * ez < m2) return false;
  }
  return inside;
}

function makeRoadIndex(roads, maxCls = 4) {
  const S = 25, grid = new Map();
  for (const r of roads) {
    if (r.c > maxCls) continue;
    const P = r.pts, hw = r.w * 0.5;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
      for (let gi = Math.floor((Math.min(ax, bx) - hw) / S); gi <= Math.floor((Math.max(ax, bx) + hw) / S); gi++)
        for (let gj = Math.floor((Math.min(az, bz) - hw) / S); gj <= Math.floor((Math.max(az, bz) + hw) / S); gj++) {
          const k = gi * 100003 + gj;
          let a = grid.get(k); if (!a) grid.set(k, a = []);
          a.push([ax, az, bx, bz, hw]);
        }
    }
  }
  return (x, z, pad = 0) => {
    for (const [ax, az, bx, bz, hw] of grid.get(Math.floor(x / S) * 100003 + Math.floor(z / S)) || []) {
      const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
      let t = L ? ((x - ax) * dx + (z - az) * dz) / L : 0;
      t = Math.max(0, Math.min(1, t));
      if (Math.hypot(x - ax - t * dx, z - az - t * dz) < hw + pad) return true;
    }
    return false;
  };
}

function segN(P, i) {
  const a = P[i ? i - 1 : 0], b = P[i + 1 < P.length ? i + 1 : i];
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
  return [-dz / L, dx / L];
}

function ribbon(B, P, w, dy, col, off, uvS = 0, det = 0, loc = false) {
  const hw = w * 0.5, arrY = Array.isArray(dy);
  let prev = -1, arc = 0;
  for (let i = 0; i < P.length; i++) {
    if (i) arc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    const [nx, nz] = segN(P, i), px = P[i][0], pz = P[i][1];
    const lx = px + nx * (off + hw), lz = pz + nz * (off + hw);
    const rx = px + nx * (off - hw), rz = pz + nz * (off - hw);
    const l = B.v(lx, arrY ? dy[i] : heightAt(lx, lz) + dy, lz, 0, 1, 0, col[0], col[1], col[2], loc ? hw * uvS : (uvS ? lx * uvS : 0.06), loc ? arc * uvS : (uvS ? lz * uvS : 0.06), det);
    const r = B.v(rx, arrY ? dy[i] : heightAt(rx, rz) + dy, rz, 0, 1, 0, col[0], col[1], col[2], loc ? -hw * uvS : (uvS ? rx * uvS : 0.06), loc ? arc * uvS : (uvS ? rz * uvS : 0.06), det);
    if (!arrY) {
      const cy = heightAt(px, pz) + dy, P3 = B.p, my = (P3[l * 3 + 1] + P3[r * 3 + 1]) * 0.5;
      if (cy > my) { P3[l * 3 + 1] += cy - my; P3[r * 3 + 1] += cy - my; }
    }
    if (prev >= 0) { B.tri(prev, prev + 1, l, 0, 1, 0); B.tri(prev + 1, r, l, 0, 1, 0); }
    prev = l;
  }
}

function extrude(B, P, ys, prof, col, det = -1) {
  const arrY = Array.isArray(ys);
  for (let e = 0; e + 1 < prof.length; e++) {
    const [oa, ya] = prof[e], [ob, yb] = prof[e + 1];
    const dO = ob - oa, dY = yb - ya, pl = Math.hypot(dO, dY) || 1, no = -dY / pl, ny = dO / pl;
    let prev = -1, arc = 0;
    for (let i = 0; i < P.length; i++) {
      if (i) arc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      const [nx, nz] = segN(P, i), px = P[i][0], pz = P[i][1];
      const fnx = nx * no, fnz = nz * no, sh = 0.72 + 0.16 * ny + 0.10 * Math.abs(fnx);
      const by = arrY ? ys[i] : heightAt(px, pz) + ys;
      const va = B.v(px + nx * oa, by + ya, pz + nz * oa, fnx, ny, fnz, col[0] * sh, col[1] * sh, col[2] * sh, 0, arc, det);
      const vb = B.v(px + nx * ob, by + yb, pz + nz * ob, fnx, ny, fnz, col[0] * sh, col[1] * sh, col[2] * sh, 1, arc, det);
      if (prev >= 0) { B.tri(prev, prev + 1, va, fnx, ny, fnz); B.tri(prev + 1, vb, va, fnx, ny, fnz); }
      prev = va;
    }
  }
}

function rbtIsland(B, cx, cz, r0, roadY) {
  const N = 28, r1 = Math.max(0.8, r0 - 0.5), ring = [];
  for (let i = 0; i <= N; i++) { const a = i * 6.283185 / N; ring.push([cx + Math.cos(a) * r0, cz + Math.sin(a) * r0]); }
  extrude(B, ring, roadY, [[0, 0], [0, 0.24], [0.5, 0.24]], CURB);
  const ctr = B.v(cx, heightAt(cx, cz) + roadY + Math.min(0.85, 0.35 + r1 * 0.04), cz, 0, 1, 0, TURF[0], TURF[1], TURF[2], 0.06, 0.06, -1);
  let prev = -1;
  for (let i = 0; i <= N; i++) {
    const a = i * 6.283185 / N, x = cx + Math.cos(a) * r1, z = cz + Math.sin(a) * r1;
    const v = B.v(x, heightAt(x, z) + roadY + 0.22, z, 0, 1, 0, TURF[0] * 0.88, TURF[1] * 0.88, TURF[2] * 0.88, 0.06, 0.06, -1);
    if (prev >= 0) B.tri(ctr, v, prev, 0, 1, 0);
    prev = v;
  }
}

function buildViaduct(B, P, ys, w, c, isNear, onGround) {
  const hw = w * 0.5, bw = hw * 0.64;
  extrude(B, P, ys, [[hw, 0], [hw, -0.48], [bw, -1.38], [-bw, -1.38], [-hw, -0.48], [-hw, 0]], CONC);
  for (const s of [1, -1]) {
    const a = s > 0 ? hw - 0.36 : -hw, b = s > 0 ? hw : -(hw - 0.36);
    extrude(B, P, ys, [[a, 0], [a, 0.98], [b, 0.98], [b, 0]], CURB);
  }
  if (!isNear) return;
  if (c === 0) {
    const sp = [], sy = [];
    for (let i = 0; i < P.length; i++) if (ys[i] - heightAt(P[i][0], P[i][1]) > 2.6) { sp.push(P[i]); sy.push(ys[i]); }
    if (sp.length >= 2) for (const s of [1, -1]) {
      const a = s > 0 ? hw - 0.1 : -hw, b = s > 0 ? hw : -(hw - 0.1);
      extrude(B, sp, sy, [[a, 0.98], [a, 3.05], [b, 3.05], [b, 0.98]], BARR, -2);
    }
  }
  let acc = 0, nextP = 18;
  for (let i = 1; i + 1 < P.length; i++) {
    acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    const [px, pz] = P[i];
    if (acc < nextP || ys[i] - heightAt(px, pz) < 3.4) continue;
    nextP = acc + 32;
    const [nx, nz] = segN(P, i), capY = ys[i] - 2.45;
    box(B, px, capY, pz, Math.min(w * 0.7, 12.5), 1.12, 1.7, CONC, nx, nz, -1);
    const cols = w > 16 ? [-w * 0.22, w * 0.22] : [0];
    for (const co of cols) {
      const cx = px + nx * co, cz = pz + nz * co;
      if (onGround && cols.length === 1 && onGround(cx, cz, 0.8)) continue;
      const cg = heightAt(cx, cz) - 2.5;
      box(B, cx, cg, cz, 1.9, capY - cg + 0.1, 1.5, CONC, nx, nz, -1);
    }
  }
}

function pointInPoly(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// These three archive footprints trace Dobongsan's two Line 1 canopies
// (OSM platforms 624700677–680) and the Line 7 platform hall (OSM 201236014).
function dobongsanCanopy(x0, x1, z0, z1) {
  if (z0 < -13765 || z1 > -13542 || z1 < -13566) return 0;
  if (x0 >= 5988 && x1 <= 6026 && z1 - z0 > 215) return 4;
  if (x0 >= 6017 && x1 <= 6080 && z1 - z0 > 160 && z1 - z0 < 166) return 6;
  return 0;
}

function buildPlatformCanopy(B, P, z0, z1, ground, clearance, winding, coll, detailed) {
  // Clearances are rendering estimates. The plan outline comes from the chunk.
  const roofY = ground + clearance;
  const thickness = 0.3;
  const roofColor = lin(clearance === 4 ? [0.57, 0.62, 0.65] : [0.67, 0.72, 0.74]);
  const n = P.length / 2;
  const roof = B.p.length / 3;
  for (let i = 0; i < n; i++) {
    B.v(P[i * 2], roofY + thickness, P[i * 2 + 1], 0, 1, 0, ...roofColor, 0.06, 0.06);
  }
  const underside = B.p.length / 3;
  for (let i = 0; i < n; i++) {
    B.v(P[i * 2], roofY, P[i * 2 + 1], 0, -1, 0, ...roofColor, 0.06, 0.06);
  }
  const triangles = earcut(P, null, 2);
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i], b = triangles[i + 1], c = triangles[i + 2];
    B.tri(roof + a, roof + b, roof + c, 0, 1, 0);
    B.tri(underside + a, underside + b, underside + c, 0, -1, 0);
  }

  const orientation = winding < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ax = P[i * 2], az = P[i * 2 + 1];
    const bx = P[j * 2], bz = P[j * 2 + 1];
    const length = Math.hypot(bx - ax, bz - az);
    if (length < 0.05) continue;
    const nx = orientation * (bz - az) / length, nz = orientation * (ax - bx) / length;
    const a = B.v(ax, roofY, az, nx, 0, nz, ...roofColor, 0.06, 0.06);
    const b = B.v(bx, roofY, bz, nx, 0, nz, ...roofColor, 0.06, 0.06);
    const c = B.v(bx, roofY + thickness, bz, nx, 0, nz, ...roofColor, 0.06, 0.06);
    const d = B.v(ax, roofY + thickness, az, nx, 0, nz, ...roofColor, 0.06, 0.06);
    B.tri(a, b, c, nx, 0, nz);
    B.tri(a, c, d, nx, 0, nz);
  }

  const postColor = lin([0.72, 0.73, 0.73]);
  for (let z = z0 + 8; z < z1 - 5; z += detailed ? 16 : 32) {
    let left = Infinity, right = -Infinity;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const az = P[j * 2 + 1], bz = P[i * 2 + 1];
      if ((az > z) === (bz > z)) continue;
      const ax = P[j * 2], bx = P[i * 2];
      const x = ax + (bx - ax) * (z - az) / (bz - az);
      left = Math.min(left, x); right = Math.max(right, x);
    }
    if (right - left < 1) continue;
    const wide = clearance === 6;
    for (const fraction of wide ? [0.15, 0.85] : [0.5]) {
      const x = left + (right - left) * fraction;
      if (!pointInPoly(x, z, P)) continue;
      const y = heightAt(x, z) - 0.2;
      box(B, x, y, z, 0.4, roofY - y, 0.4, postColor);
      if (detailed) {
        const x0 = x - 0.2, x1 = x + 0.2, z0 = z - 0.2, z1 = z + 0.2;
        coll.push({ pts: [x0, z0, x1, z0, x1, z1, x0, z1], x0, x1, z0, z1, top: roofY });
      }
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
const PILOTI_P = 0.5;
const HIP_P = 0.3;
const GABLE_COL = [lin([0.3, 0.4, 0.52]), lin([0.44, 0.45, 0.46])]; // [T48] 공장 강판 지붕(추정)
const BALC_H = 1.2, BALC_OUT = 0.2; // [T42] 판상형 아파트 발코니 난간 띠 높이·돌출 m (절차적 추정)
const SLAB_ASPECT = 1.8;       // [T32] 판상형 아파트 판정 종횡비 (장축/단축)
const ROOFTOP_TANK_P = 0.7;    // [T33] 저층 주거 옥상 물탱크 확률
const ROOFTOP_AC_P = 0.35;     // [T33] 옥상 실외기 확률
const TANK_COL = [[0.78, 0.80, 0.82], [0.25, 0.45, 0.70], [0.45, 0.65, 0.50], [0.25, 0.45, 0.70], [0.88, 0.88, 0.85]].map(lin); // 스테인리스·청색 FRP·연녹·백색
const AC_COL = lin([0.86, 0.86, 0.82]);

function buildChunkMesh(buf, lod) {
  const isNear = lod === 'near';
  const ch = decodeChunk(buf);
  const noWallDetail = 10000;
  const wallB = new GeoBuf(noWallDetail), glassB = new GeoBuf(), shopB = new GeoBuf();
  const detB = new GeoBuf(noWallDetail); // [T46] 근거리 전용 디테일(발코니·코어 옥탑·물탱크·실외기) — 청크 거리로 숨김
  const roadB = new GeoBuf(0), waterB = new GeoBuf();
  const street = isNear ? makeRoadIndex(ch.roads, 4) : null;
  const mainSt = isNear ? makeRoadIndex(ch.roads, 3) : null; // [T53] 다세대 상가 띠는 c≤3 도로변 위주
  const onRoad = isNear ? makeRoadIndex(ch.roads, 7) : null;
  const coll = [];

  // ── 건물 ──
  for (const b of ch.buildings) {
    const h = b.h, k = b.k, isFill = !!(b.flags & BFLAG_FILL);
    const P = b.pts, n = P.length >> 1;
    if (n < 3) continue;
    let gmin = Infinity, gmax = -Infinity, gsum = 0, cx = 0, cz = 0, s = 0;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const x = P[i * 2], z = P[i * 2 + 1], g = heightAt(x, z);
      if (g < gmin) gmin = g; if (g > gmax) gmax = g; gsum += g; cx += x; cz += z;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z;
      const j = (i + 1) % n;
      s += x * P[j * 2 + 1] - P[j * 2] * z;
    }
    cx /= n; cz /= n;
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
      Math.abs(cx + 98.6) < 2 && Math.abs(cz + 1160) < 2 &&
      Math.abs(x1 - x0 - 21.9) < 1 && Math.abs(z1 - z0 - 16.2) < 1;
    const gc = heightAt(cx, cz);
    const base = gmin - 1.2, top = Math.max(Math.min(gsum / n, gc) + h, gmax + 2.6);
    const r = rnd(Math.round(cx * 3), Math.round(cz * 3)), r2 = rnd(Math.round(cz * 5), Math.round(cx * 2));
    const glass = !palaceGate && !isFill && (!!(b.flags & BFLAG_GLASS) || (k === 3 && h >= 20 && r2 < 0.75) || (k !== 1 && k !== 2 && h >= 40 && r2 < 0.6) || (k === 7 && h >= 20 && r2 < 0.3));
    const pal = glass ? GLASS : (WALL[k] || WALL[0]);
    const wc = lin(palaceGate ? [0.47, 0.23, 0.17] : pal[Math.floor(r * pal.length)]);
    const roofIdx = unpackRoofIndex(b.flags);
    let rc;
    if (palaceGate) {
      rc = lin([0.22, 0.23, 0.24]);
    } else if (roofIdx > 0 && ROOF_PALETTE[roofIdx]) {
      const rp = ROOF_PALETTE[roofIdx];
      const tone = 0.93 + rnd(Math.round(cx * 7), Math.round(cz * 7)) * 0.14;
      rc = lin([
        Math.min(1, rp[0] * tone),
        Math.min(1, rp[1] * tone),
        Math.min(1, rp[2] * tone),
      ]);
    } else {
      rc = lin(k === 2 && r > 0.35 ? ROOF[1 + Math.floor(rnd(Math.round(cz), 7) * 2)] : ROOF[r > 0.7 ? 3 : 0]);
    }
    const W = (glass && isNear) ? glassB : wallB;
    // [T55] 창 간격: 다세대·상업·공공은 건물 해시 0.8~1.15배(같은 리듬 반복 완화), 12m+ 공장은 1.6m 띠창 — 절차적 추정
    const bay = glass || (k === 6 && h >= 12) ? 1.6 : k === 1 ? 3.0 : k === 4 ? 3.3 : (k === 3 ? 3.6 : 3.3) * (0.8 + 0.35 * rnd(Math.round(cx * 13), Math.round(cz * 13)));
    const floor = glass ? 3.8 : k === 4 || k === 7 ? 3.6 : k === 1 ? 2.9 : 3.1;
    const shopOK = !palaceGate && isNear && h >= 6.5 && k !== 1 && k !== 4 && k !== 5 && k !== 6;
    const roofIsGiwa = palaceGate || (k === 2 && (roofIdx === 0 || roofIdx === 8 || roofIdx === 15));
    const detailFacade = isNear && !isFill && !roofIsGiwa && h >= 6 && top - base > 6;
    const cop = glass ? COPING_GLASS : wc;
    // [T35] 외벽(코핑 제외) 높이를 정수 층으로 나눠 창문 줄이 맨 위에서 잘리지 않게 층고 보정 (±층고 절반 이내)
    const facadeH = (detailFacade ? top - COPING_H : top) - gc;
    const rows = Math.max(1, Math.round(facadeH / floor));
    const floorA = facadeH > floor * 0.6 ? facadeH / rows : floor;
    // [T32] 판상형 아파트 측벽: 풋프린트 장축(최장변 방향) 종횡비 ≥ 1.8이면 장축에 수직인 짧은 변은 무창 측벽
    let slabAx = 0, slabAz = 0, slabW = 0, slabA0 = 0, slabA1 = 0, slabWc = 0;
    if (k === 1 && h >= 15 && !glass && n >= 4) {
      let bestL = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ex = P[j * 2] - P[i * 2], ez = P[j * 2 + 1] - P[i * 2 + 1], L = Math.hypot(ex, ez);
        if (L > bestL) { bestL = L; slabAx = ex / L; slabAz = ez / L; }
      }
      let a0 = Infinity, a1 = -Infinity, w0 = Infinity, w1 = -Infinity;
      for (let i = 0; i < n; i++) {
        const x = P[i * 2], z = P[i * 2 + 1], a = x * slabAx + z * slabAz, w = -x * slabAz + z * slabAx;
        if (a < a0) a0 = a; if (a > a1) a1 = a; if (w < w0) w0 = w; if (w > w1) w1 = w;
      }
      slabW = w1 - w0; slabA0 = a0; slabA1 = a1; slabWc = (w0 + w1) * 0.5;
      if (!(slabW > 4 && (a1 - a0) / slabW >= SLAB_ASPECT)) slabW = 0;
    }
    const copTone = glass ? 1 : COPING_TONE;
    const balc = detailFacade && k === 1 && h >= 15 && !glass; // [T43] 판상형(slabW>0) 포함 15m+ 아파트 전체
    // [T44] 직사각형 다세대 모임지붕(절차적 추정): 4각·각 모서리 직각 근사·장단변 4m+일 때 해시 30%
    let hipRise = 0;
    const gable = k === 6 && !glass && isNear && !isFill && h >= 4 && h < 12 && n === 4; // [T48] 저층 공장 박공지붕
    if (gable || (k === 2 && !glass && detailFacade && h >= 9 && h < 20 && n === 4 && rnd(Math.round(cx * 5), Math.round(cz * 5)) < HIP_P)) {
      let ok = true;
      for (let i = 0; i < 4 && ok; i++) {
        const a = (i + 3) % 4, b = (i + 1) % 4;
        const e1x = P[i * 2] - P[a * 2], e1z = P[i * 2 + 1] - P[a * 2 + 1], e2x = P[b * 2] - P[i * 2], e2z = P[b * 2 + 1] - P[i * 2 + 1];
        const l1 = Math.hypot(e1x, e1z), l2 = Math.hypot(e2x, e2z);
        if (l1 < 4 || l2 < 4 || Math.abs(e1x * e2x + e1z * e2z) > 0.17 * l1 * l2) ok = false;
      }
      if (ok) {
        const l0 = Math.hypot(P[2] - P[0], P[3] - P[1]), l1 = Math.hypot(P[4] - P[2], P[5] - P[3]);
        hipRise = gable ? Math.min(2, Math.min(l0, l1) * 0.15) : Math.min(2.4, Math.min(l0, l1) * 0.3);
      }
    }
    const piloti = k === 2 && !glass && detailFacade && h >= 9 && h < 20 && rnd(Math.round(cx * 3), Math.round(cz * 3)) < PILOTI_P;

    let per = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
      const dx = xj - xi, dz = zj - zi, L = Math.hypot(dx, dz);
      if (L < 0.05) continue;
      let nx = dz / L, nz = -dx / L; if (s < 0) { nx = -nx; nz = -nz; }
      const shade = 0.9 + 0.1 * Math.abs(nx);
      const bays = Math.max(1, Math.round(L / bay)), u0 = Math.round(per), u1 = u0 + bays;
      let lo = base;
      if (shopOK && L >= 3) {
        const mx = (xi + xj) * 0.5, mz = (zi + zj) * 0.5;
        // [T53] 다세대(k=2)는 c≤3 도로에 면하거나 건물 해시 22%만 상가 띠 — 골목 1층은 대부분 공동현관·필로티(절차적 추정)
        if ((k !== 2 || mainSt(mx + nx * 4, mz + nz * 4, 2) || mainSt(mx + nx * 10, mz + nz * 10, 2) || rnd(Math.round(cx * 11), Math.round(cz * 11)) < 0.22) &&
          (street(mx + nx * 4, mz + nz * 4, 2) || street(mx + nx * 10, mz + nz * 10, 2) || street(mx + nx * 16, mz + nz * 16, 1))) {
          const sc = lin(SIGN[Math.floor(rnd(Math.round(mx), Math.round(mz)) * SIGN.length)]);
          const st = gc + SHOP_H, sb = Math.max(1, Math.round(L / 4.5)), vb = (base - st) / SHOP_H + 1;
          const A = shopB.v(xi, base, zi, nx, 0, nz, sc[0], sc[1], sc[2], 0, vb);
          const Bv = shopB.v(xj, base, zj, nx, 0, nz, sc[0], sc[1], sc[2], sb, vb);
          const Cv = shopB.v(xj, st, zj, nx, 0, nz, sc[0], sc[1], sc[2], sb, 1);
          const D = shopB.v(xi, st, zi, nx, 0, nz, sc[0], sc[1], sc[2], 0, 1);
          shopB.tri(A, Bv, Cv, nx, 0, nz); shopB.tri(A, Cv, D, nx, 0, nz);
          lo = st;
        }
      }
      if (k === 6 && isNear && !glass && !isFill && L >= 7 && street(xi + dx / 2 + nx * 6, zi + dz / 2 + nz * 6, 2)) {
        // [T58] 공장 도로면 1층 화물 셔터(절차적 추정): 변 중앙 폭 ≤5m·높이 ≤4.2m 회색 0.3m 교차 톤 슬랫, detB(근거리 전용·추가 DC 0)
        const mx = xi + dx / 2 + nx * 0.06, mz = zi + dz / 2 + nz * 0.06, w = Math.min(2.5 / L, 0.22), ya = heightAt(mx, mz), yb = ya + Math.min(4.2, h * 0.55);
        for (let y = ya, t = 0.56; y < yb; y += 0.3, t = 1.06 - t) wq(detB, mx - dx * w, mz - dz * w, mx + dx * w, mz + dz * w, y, Math.min(y + 0.3, yb), nx, nz, t, t + 0.02, t + 0.04, 2);
      }
      const sideWall = slabW > 0 && Math.abs(dx * slabAx + dz * slabAz) / L < 0.5 && L <= slabW * 1.25;
      const sw = sideWall ? 0.94 : 1; // 무창 측벽은 벽색보다 약간 어둡게 (평면 단색 판 구분)
      const r0 = wc[0] * shade * sw, g0 = wc[1] * shade * sw, b0 = wc[2] * shade * sw;
      const uLo = palaceGate || sideWall ? 0.06 : u0, uHi = palaceGate || sideWall ? 0.06 : u1;
      // Interpolate the terrain baseline along the facade edge.
      const gi = W === wallB ? heightAt(xi, zi) : 0;
      const gj = W === wallB ? heightAt(xj, zj) : 0;
      // [T30] Near LOD 기본 건물: 상단 0.9m 무창 난간 띠(코핑) + 지면 접촉 음영 행 (정점색·추가 DC 0)
      const facadeTop = detailFacade ? top - COPING_H : top;
      const vb = (lo - gc) / floorA, vt = (facadeTop - gc) / floorA;
      const aoY = gc + AO_H;
      const ao = detailFacade && lo === base && aoY < facadeTop - 0.5;
      const fA = ao ? AO_BASE : 1;
      const pil = ao && piloti; // 필로티면 하단 창문 정점 불필요
      const A = pil ? -1 : W.v(xi, lo, zi, nx, 0, nz, r0 * fA, g0 * fA, b0 * fA, uLo, vb, lo - gi);
      const Bv = pil ? -1 : W.v(xj, lo, zj, nx, 0, nz, r0 * fA, g0 * fA, b0 * fA, uHi, vb, lo - gj);
      let A2 = A, B2 = Bv;
      if (ao) {
        const va = (aoY - gc) / floorA;
        A2 = W.v(xi, aoY, zi, nx, 0, nz, r0, g0, b0, uLo, va, aoY - gi);
        B2 = W.v(xj, aoY, zj, nx, 0, nz, r0, g0, b0, uHi, va, aoY - gj);
        if (pil) {
          // [T38] 1층 필로티: 무창 단색 텍셀(0.06) + 어두운 톤 → 기둥 사이 빈 주차 공간처럼 보이게 (야간 발광 없음)
          const pr = PILOTI_COL[0] * shade, pg = PILOTI_COL[1] * shade, pb = PILOTI_COL[2] * shade;
          // [T39] 기둥: 양끝 0.35m(인접 변과 합쳐 모서리 기둥) + 9m 넘는 변은 중간 0.5m 벽색 기둥 사이 빈 공간
          // detail=2: 셰이더 석재 기단(detail<1m) 제외 → 바닥까지 빈 공간
          const cw = 0.35, mid = L > 9 ? 0.25 : 0;
          // 2.5m 미만 짧은 변(곡선 모서리 분할 등)은 통째로 기둥 → 꼭짓점마다 줄무늬 방지
          const cuts = L < 2.5 ? [0, L] : mid ? [0, cw, L * 0.5 - mid, L * 0.5 + mid, L - cw, L] : [0, cw, L - cw, L];
          const kr = r0 * 0.86, kg = g0 * 0.86, kb = b0 * 0.86;
          for (let c = 0; c + 1 < cuts.length; c++) {
            const t0 = cuts[c] / L, t1 = cuts[c + 1] / L, col = !(c & 1);
            const R = col ? kr : pr, G = col ? kg : pg, Bc = col ? kb : pb;
            const xa = xi + dx * t0, za = zi + dz * t0, xb = xi + dx * t1, zb = zi + dz * t1;
            wq(W, xa, za, xb, zb, lo, aoY, nx, nz, R, G, Bc, 2);
          }
        } else { W.tri(A, Bv, B2, nx, 0, nz); W.tri(A, B2, A2, nx, 0, nz); }
      }
      const Cv = W.v(xj, facadeTop, zj, nx, 0, nz, r0, g0, b0, uHi, vt, facadeTop - gj);
      const D = W.v(xi, facadeTop, zi, nx, 0, nz, r0, g0, b0, uLo, vt, facadeTop - gi);
      W.tri(A2, B2, Cv, nx, 0, nz); W.tri(A2, Cv, D, nx, 0, nz);
      if (balc && !sideWall && L >= 6) {
        // [T42·T43] 판상형·탑상형 아파트: 2층부터 층마다 난간 띠(앞면 + 밑면) — 아래 창 절반을 가려 발코니 입면처럼
        const br = Math.min(1, wc[0] * 0.3 + 0.62) * shade, bg = Math.min(1, wc[1] * 0.3 + 0.62) * shade, bb = Math.min(1, wc[2] * 0.3 + 0.6) * shade;
        const ox = nx * BALC_OUT, oz = nz * BALC_OUT;
        const ge = Math.max(heightAt(xi + ox, zi + oz), heightAt(xj + ox, zj + oz)) + 2.2; // [T56] 경사지 오르막 쪽 지면 아래 층 띠 생략
        for (let f = 1; f < rows; f++) {
          const y0 = gc + f * floorA, y1 = y0 + BALC_H;
          if (y1 > facadeTop - 0.2) break;
          if (y0 < ge) continue;
          wq(detB, xi + ox, zi + oz, xj + ox, zj + oz, y0, y1, nx, nz, br, bg, bb, 2);
          // [T57] 난간 위~윗층 슬래브 0.35m 아래 가로 유리 띠(확장 발코니 창, 절차적 추정) — glassB 재사용·창 칸 UV로 실내 시차
          wq(glassB, xi + ox / 2, zi + oz / 2, xj + ox / 2, zj + oz / 2, y1, Math.min(y0 + floorA - 0.35, facadeTop), nx, nz, 0.78, 0.85, 0.92, undefined, Math.round(L / 1.6), 0.2, 0.96, 0);
          // 밑면(그림자 받는 처마): 벽~돌출 끝
          const e = detB.v(xi, y0, zi, 0, -1, 0, br * 0.6, bg * 0.6, bb * 0.6, 0.06, 0.06, 2), g = detB.v(xj, y0, zj, 0, -1, 0, br * 0.6, bg * 0.6, bb * 0.6, 0.06, 0.06, 2);
          const a2 = detB.v(xi + ox, y0, zi + oz, 0, -1, 0, br * 0.6, bg * 0.6, bb * 0.6, 0.06, 0.06, 2), b2 = detB.v(xj + ox, y0, zj + oz, 0, -1, 0, br * 0.6, bg * 0.6, bb * 0.6, 0.06, 0.06, 2);
          detB.tri(e, b2, g, 0, -1, 0); detB.tri(e, a2, b2, 0, -1, 0);
        }
      }
      if (detailFacade) {
        // 코핑 띠: 지붕과 같은 단색 아틀라스 텍셀(0.06) → 창문 패턴 없이 벽색보다 약간 밝은 마감 띠
        const cr = Math.min(1, cop[0] * copTone) * shade, cg = Math.min(1, cop[1] * copTone) * shade, cb = Math.min(1, cop[2] * copTone) * shade;
        wq(wallB, xi, zi, xj, zj, facadeTop, top, nx, nz, cr, cg, cb);
      }
      per += bays;
    }

    // 지붕 삼각화 (직접 Float32Array earcut — Vector2 힙 할당 및 Three.js 의존 제거)
    const tris = earcut(P, null, 2);
    const o = wallB.p.length / 3;
    const giwa = roofIsGiwa;
    for (let i = 0; i < n; i++) wallB.v(P[i * 2], top, P[i * 2 + 1], 0, 1, 0, rc[0], rc[1], rc[2], 0.06, 0.06, giwa ? -noWallDetail : noWallDetail);
    for (let t = 0; t + 2 < tris.length; t += 3) {
      wallB.tri(o + tris[t], o + tris[t + 1], o + tris[t + 2], 0, 1, 0);
    }

    // Near LOD 옥탑 (파라펫·설비실 톤 대비)
    if (isNear && !isFill && (x1 - x0) * (z1 - z0) > 250 && h > 12 && n >= 4) {
      const oc = [wc[0] * 0.88, wc[1] * 0.88, wc[2] * 0.90];
      if (slabW > 0) {
        // [T40] 판상형 아파트: 장축을 따라 약 24m마다 계단·승강기 코어 옥탑(장축 방향 회전 상자, 절차적 추정)
        const len = slabA1 - slabA0, cores = Math.max(1, Math.round(len / 24)), cd = slabW * 0.55;
        for (let c = 0; c < cores; c++) {
          const a = slabA0 + len * (c + 0.5) / cores;
          const ox = a * slabAx - slabWc * slabAz, oz = a * slabAz + slabWc * slabAx;
          if (insideWithMargin(P, n, ox, oz, Math.min(3, cd * 0.5))) box(detB, ox, top, oz, 6, 3.2, cd, oc, slabAx, slabAz);
        }
      } else {
        const pw = Math.min(x1 - x0, z1 - z0) * 0.22;
        box(wallB, cx, top, cz, pw, 3, pw, oc);
      }
    }

    // [T33] 저층 다세대·단독 평지붕 옥상 소품 (물탱크 · 실외기) — 장식용 결정론적 배치(실측 아님), Near LOD 전용
    if (isNear && !isFill && !roofIsGiwa && !hipRise && (k === 2 || (k === 1 && h < 15)) && h >= 6 && h < 20) {
      const area = Math.abs(s) * 0.5;
      if (area >= 40) {
        const hv = rnd(Math.round(cx * 11), Math.round(cz * 13));
        if (hv < ROOFTOP_TANK_P) {
          const vi = Math.floor(rnd(Math.round(cz * 17), Math.round(cx * 19)) * n);
          const px = cx + (P[vi * 2] - cx) * 0.45, pz = cz + (P[vi * 2 + 1] - cz) * 0.45;
          const sz = 1.2 + hv * 0.8;
          if (insideWithMargin(P, n, px, pz, sz * 0.5 + 0.4)) {
            const th = 0.8 + hv * 0.4, hs = sz * 0.5; // 0.8~1.08m: 점프(정점 0.9m)로 올라설 수 있는 높이
            box(detB, px, top, pz, sz, th, sz, TANK_COL[Math.floor(hv * 97) % TANK_COL.length]);
            // [FUN-07] 물탱크도 충돌·착지 대상(점프로 올라설 수 있음) — tank 플래그로 구분
            coll.push({ pts: [px - hs, pz - hs, px + hs, pz - hs, px + hs, pz + hs, px - hs, pz + hs], x0: px - hs, z0: pz - hs, x1: px + hs, z1: pz + hs, top: top + th, tank: 1, bx: x0, bz: z0 }); // [T52] bx,bz: 소속 건물 식별(콤보 판정)
          }
        }
        if (rnd(Math.round(cx * 23), Math.round(cz * 29)) < ROOFTOP_AC_P) {
          const vj = Math.floor(rnd(Math.round(cx * 31), Math.round(cz * 37)) * n);
          const qx = cx + (P[vj * 2] - cx) * 0.7, qz = cz + (P[vj * 2 + 1] - cz) * 0.7;
          if (insideWithMargin(P, n, qx, qz, 0.8)) box(detB, qx, top, qz, 0.9, 0.65, 0.45, AC_COL);
        }
      }
    }

    let ridge;
    if (hipRise) {
      // [T44] 모임지붕: 용마루는 장축 방향, 양끝은 45° 내림(평면상) — 4면(사다리꼴 2 + 삼각 2)
      const s0 = Math.hypot(P[2] - P[0], P[3] - P[1]) >= Math.hypot(P[4] - P[2], P[5] - P[3]) ? 0 : 1; // 장변 시작 꼭짓점
      const A = s0, B = (s0 + 1) % 4, C = (s0 + 2) % 4, D = (s0 + 3) % 4;
      const ax = P[A * 2], az = P[A * 2 + 1], bx = P[B * 2], bz = P[B * 2 + 1], qx = P[C * 2], qz = P[C * 2 + 1], dx2 = P[D * 2], dz2 = P[D * 2 + 1];
      const Lx = bx - ax, Lz = bz - az, LL = Math.hypot(Lx, Lz), ux = Lx / LL, uz = Lz / LL;
      const W = Math.hypot(qx - bx, qz - bz), ins = gable ? 0 : Math.min(W * 0.5, LL * 0.5 - 0.1);
      const mx = (ax + bx + qx + dx2) * 0.25, mz = (az + bz + qz + dz2) * 0.25, ry = top + hipRise;
      const r1x = mx - ux * (LL * 0.5 - ins), r1z = mz - uz * (LL * 0.5 - ins), r2x = mx + ux * (LL * 0.5 - ins), r2z = mz + uz * (LL * 0.5 - ins);
      const run = W * 0.5;
      ridge = [r1x, r1z, r2x, r2z, hipRise, run, ins]; // [T49·T52] 충돌: 장변 경사(용마루 수직 거리/run)·끝면 경사(용마루 끝 너머 거리/ins) 중 큰 쪽 — 평면 지붕면과 일치
      const hc = gable ? GABLE_COL[rnd(Math.round(cx * 3), Math.round(cz * 3)) < 0.5 ? 0 : 1] : rc;
      const face = (pts, ex, ez, wall) => { // ex,ez: 바깥 수평 법선, wall: [T48] 수직 박공벽(외벽색)
        const nl = wall ? 1 : Math.hypot(ex * hipRise, run, ez * hipRise), fnx = wall ? ex : ex * hipRise / nl, fny = wall ? 0 : run / nl, fnz = wall ? ez : ez * hipRise / nl;
        const c = wall ? wc : hc, sh = wall ? 1 : 0.82 + 0.18 * fny;
        const ids = pts.map(([x, y, z]) => wallB.v(x, y, z, fnx, fny, fnz, c[0] * sh, c[1] * sh, c[2] * sh, 0.06, 0.06, noWallDetail));
        wallB.tri(ids[0], ids[1], ids[2], fnx, fny, fnz);
        if (ids.length === 4) wallB.tri(ids[0], ids[2], ids[3], fnx, fny, fnz);
      };
      const out = (x0e, z0e, x1e, z1e) => { let ex = z1e - z0e, ez = -(x1e - x0e); const l = Math.hypot(ex, ez); ex /= l; ez /= l; if (((x0e + x1e) * 0.5 - mx) * ex + ((z0e + z1e) * 0.5 - mz) * ez < 0) { ex = -ex; ez = -ez; } return [ex, ez]; };
      let o1 = out(ax, az, bx, bz); face([[ax, top, az], [bx, top, bz], [r2x, ry, r2z], [r1x, ry, r1z]], o1[0], o1[1]);
      o1 = out(qx, qz, dx2, dz2); face([[qx, top, qz], [dx2, top, dz2], [r1x, ry, r1z], [r2x, ry, r2z]], o1[0], o1[1]);
      o1 = out(bx, bz, qx, qz); face([[bx, top, bz], [qx, top, qz], [r2x, ry, r2z]], o1[0], o1[1], gable);
      o1 = out(dx2, dz2, ax, az); face([[dx2, top, dz2], [ax, top, az], [r1x, ry, r1z]], o1[0], o1[1], gable);
    }

    if (isNear) {
      coll.push({ pts: P, x0, z0, x1, z1, top: top + hipRise, ridge });
    }
  }

  // ── 길 · 노면 표시 ──
  // [SENTINEL-10] 한강 27개 교량 수면 회랑 위 평면 도로 띠(Overture/OSM 교량 way를 지형=수면 높이로 깐 중복) 마스킹
  //   → 수면 구간은 src/hanriver.js 지형 접합 상판만 렌더, 육상 접속부는 그대로 유지
  const hcx0 = ch.tx * CHUNK_SIZE, hcz0 = ch.tz * CHUNK_SIZE;
  const maskHan = bboxTouchesHanBridges(hcx0 - 20, hcz0 - 20, hcx0 + CHUNK_SIZE + 20, hcz0 + CHUNK_SIZE + 20);
  const ways = [];
  for (const r of ch.roads) {
    const pts = [];
    for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]);
    const base = {
      c: r.c, w: r.w,
      bridge: !!(r.flags & RFLAG_BRIDGE),
      oneway: !!(r.flags & RFLAG_ONEWAY),
      bus: !!(r.flags & RFLAG_BUSLANE),
    };
    if (maskHan && r.c !== 8 && pts.length > 1) {
      for (const run of splitPolylineOutsideHanWater(pts)) ways.push({ ...base, pts: run });
    } else {
      ways.push({ ...base, pts });
    }
  }

  // [M5B-2] 회전교차로(단일·다중 일방 루프) 탐지 & 중앙 교통섬
  const rbtSeen = new Set(), rbts = [], rk = (x, z) => Math.round(x * 0.5) + ',' + Math.round(z * 0.5);
  const tryRbt = (pts, list, w, c) => {
    const n = pts.length;
    if (n < 6) return;
    let cx = 0, cz = 0, rMin = Infinity, rMax = 0, rSum = 0;
    for (const p of pts) { cx += p[0]; cz += p[1]; }
    cx /= n; cz /= n;
    for (const p of pts) { const d = Math.hypot(p[0] - cx, p[1] - cz); if (d < rMin) rMin = d; if (d > rMax) rMax = d; rSum += d; }
    const rAvg = rSum / n, inR = rAvg - w * 0.5;
    if (rAvg < 7 || rAvg > 55 || rMin / (rMax || 1) < 0.72) return;
    for (const r of list) { r.rbt = [cx, cz]; rbtSeen.add(r); }
    rbts.push([cx, cz, rAvg + w * 0.5 + 3.5]);
    if (isNear && inR >= 2.2 && !coll.some(b => cx + inR + 1.2 >= b.x0 && cx - inR - 1.2 <= b.x1 && cz + inR + 1.2 >= b.z0 && cz - inR - 1.2 <= b.z1))
      rbtIsland(roadB, cx, cz, inR, ROAD_Y[c]);
  };
  const oe = isNear ? new Map() : null;
  for (const r of ways) {
    const P = r.pts, n = P.length;
    if (r.bridge || n < 2) continue;
    if (r.c <= 5 && n >= 6 && Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < 20) { tryRbt(P, [r], r.w, r.c); continue; }
    if (oe && r.c <= 4 && r.oneway) {
      const k0 = rk(P[0][0], P[0][1]), k1 = rk(P[n - 1][0], P[n - 1][1]);
      if (k0 !== k1) (oe.get(k0) || oe.set(k0, []).get(k0)).push({ r, k1 });
    }
  }
  if (oe) for (const [sk, edges] of oe) for (const e0 of edges) {
    if (rbtSeen.has(e0.r)) continue;
    const st = [[e0]];
    while (st.length) {
      const cur = st.pop(), last = cur[cur.length - 1];
      if (last.k1 === sk && cur.length >= 2) {
        tryRbt(cur.flatMap(e => e.r.pts.slice(0, -1)), cur.map(e => e.r), e0.r.w, e0.r.c);
        break;
      }
      if (cur.length < 8) for (const nx of oe.get(last.k1) || [])
        if (!rbtSeen.has(nx.r) && !cur.some(x => x.r === nx.r)) st.push([...cur, nx]);
    }
  }

  // [M5B-2] 육상 고가도로 연속성 맵 (한강 교량은 hanriver.js 전담 → bridgeSurfaceAt 제외)
  const bk = (x, z) => Math.round(x * 0.25) + ',' + Math.round(z * 0.25);
  const brEnds = new Map();
  const isLandBr = r => r.bridge && r.c <= 5 && r.pts.length > 1 && bridgeSurfaceAt(r.pts[r.pts.length >> 1][0], r.pts[r.pts.length >> 1][1], 12) === null;
  for (const r of ways) if (isLandBr(r)) for (const p of [r.pts[0], r.pts[r.pts.length - 1]]) {
    const k = bk(p[0], p[1]); brEnds.set(k, (brEnds.get(k) || 0) + 1);
  }
  const onGround = isNear ? makeRoadIndex(ch.roads.filter(r => !(r.flags & RFLAG_BRIDGE)), 4) : null;

  // 교차로 탐지 (Near LOD, 비고가·비로터리)
  let nearJ = () => false;
  const junctions = [];
  if (isNear) {
    const nk = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2), node = new Map();
    ways.forEach((r, wi) => {
      if (r.c > 4 || r.bridge || r.rbt) return;
      r.pts.forEach((p, i) => { const k = nk(p[0], p[1]); (node.get(k) || node.set(k, { x: p[0], z: p[1], arms: [] }).get(k)).arms.push({ wi, i }); });
    });
    const jgrid = new Map(), JG = 40;
    for (const o of node.values()) {
      let deg = 0; o.R = 0;
      for (const { wi, i } of o.arms) { deg += (i > 0) + (i < ways[wi].pts.length - 1); o.R = Math.max(o.R, ways[wi].w * 0.5); }
      if (deg < 3) continue;
      junctions.push(o);
      const k = Math.floor(o.x / JG) * 100003 + Math.floor(o.z / JG);
      (jgrid.get(k) || jgrid.set(k, []).get(k)).push(o);
    }
    nearJ = (x, z) => {
      for (const [rx, rz, rr] of rbts) if (Math.hypot(rx - x, rz - z) < rr) return true;
      const gi = Math.floor(x / JG), gj = Math.floor(z / JG);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++)
        for (const j of jgrid.get((gi + a) * 100003 + gj + b) || [])
          if (Math.hypot(j.x - x, j.z - z) < j.R + 4) return true;
      return false;
    };
  }

  const roadStep = isNear ? 3 : 12;
  const sm = t => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t));
  for (const r of ways) {
    if (!isNear && r.c > 2 && r.c !== 8) continue;
    const c = r.c, w = r.w, pts = r.pts, P = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (r.rbt ? 2.2 : roadStep)));
      if (r.rbt && m > 1) {
        const [rcx, rcz] = r.rbt, a0 = Math.atan2(az - rcz, ax - rcx), r0 = Math.hypot(ax - rcx, az - rcz), r1 = Math.hypot(bx - rcx, bz - rcz);
        let da = Math.atan2(bz - rcz, bx - rcx) - a0;
        if (da > Math.PI) da -= 6.283185; else if (da < -Math.PI) da += 6.283185;
        for (let k = 1; k <= m; k++) { const t = k / m, ang = a0 + da * t, rad = r0 + (r1 - r0) * t; P.push([rcx + Math.cos(ang) * rad, rcz + Math.sin(ang) * rad]); }
      } else for (let k = 1; k <= m; k++) P.push([ax + (bx - ax) * k / m, az + (bz - az) * k / m]);
    }
    if (P.length < 2) continue;
    const assemblyWalk = ch.tx === -12 && ch.tz === 7 && c === 7 && pts.every(([x, z]) => x >= -5545 && x <= -5503 && z >= 3886 && z <= 3901);
    const rCol = lin(ROAD_COL[assemblyWalk ? 6 : c]);
    const rFlg = (r.oneway ? 1 : 0) | (((r.bus && c > 0) || (c === 1 && w >= 17.5 && !r.bridge && !r.rbt)) ? 2 : 0) | (r.rbt ? 4 : 0) | ((c === 0 || r.bridge) ? 8 : 0);
    const rCode = (c <= 4 && w >= 5 && c !== 8) ? (Math.max(10, Math.min(200, Math.round(w * 5))) * 16 + rFlg) : 0;

    if (isLandBr(r)) {
      let tot = 0; const dist = [0];
      for (let i = 1; i < P.length; i++) dist.push(tot += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const cont = p => p[0] < hcx0 + 22 || p[0] > hcx0 + 478 || p[1] < hcz0 + 22 || p[1] > hcz0 + 478 || (brEnds.get(bk(p[0], p[1])) || 0) >= 2;
      const c0 = cont(P[0]), c1 = cont(P[P.length - 1]);
      if (tot >= 22 || c0 || c1) {
        const deckH = c === 0 ? 7.8 : c <= 2 ? 6.8 : 5.8, rampL = Math.min(42, tot * 0.36), g = P.map(([x, z]) => heightAt(x, z));
        for (let pass = 0; pass < 2; pass++) for (let i = 1; i + 1 < g.length; i++) g[i] = 0.25 * g[i - 1] + 0.5 * g[i] + 0.25 * g[i + 1];
        const ys = P.map((_, i) => g[i] + ROAD_Y[c] + deckH * Math.min(c0 ? 1 : sm(dist[i] / rampL), c1 ? 1 : sm((tot - dist[i]) / rampL)));
        ribbon(roadB, P, w, ys, rCol, 0, 0.2, rCode, true);
        buildViaduct(roadB, P, ys, w, c, isNear, onGround);
        continue;
      }
    }

    if (isNear && c <= 4 && !r.bridge && !r.rbt) {
      let seg = [P[0]], segIn = nearJ(P[0][0], P[0][1]); const runs = [];
      for (let i = 1; i < P.length; i++) {
        const curIn = nearJ(P[i][0], P[i][1]); seg.push(P[i]);
        if (curIn !== segIn || i === P.length - 1) {
          ribbon(roadB, seg, w, ROAD_Y[c], rCol, 0, 0.2, segIn ? 0 : rCode, true);
          if (!segIn && seg.length > 1) runs.push(seg);
          seg = [P[i]]; segIn = curIn;
        }
      }
      if (c === 1 || c === 2) r.sidewalkRuns = runs;
      const sw = c <= 1 ? 4 : c <= 3 ? 3 : 1.8, hw = w * 0.5;
      for (const q of runs) {
        ribbon(roadB, q, sw, ROAD_Y[c] + 0.15, SIDE, hw + sw * 0.5, 0.2, 1);
        ribbon(roadB, q, sw, ROAD_Y[c] + 0.15, SIDE, -(hw + sw * 0.5), 0.2, 1);
        extrude(roadB, q, ROAD_Y[c], [[hw, 0], [hw, 0.16], [hw + 0.22, 0.16]], CURB);
        extrude(roadB, q, ROAD_Y[c], [[-hw - 0.22, 0.16], [-hw, 0.16], [-hw, 0]], CURB);
      }
    } else ribbon(c === 8 ? waterB : roadB, P, w, ROAD_Y[c], rCol, 0, c === 8 ? 0 : 0.2, (isNear || c <= 2) ? rCode : 0, c !== 8);
  }

  // [M5B-2] 교차로 횡단보도·정지선·방향 화살표 데칼 쿼드 (mats.road 병합 0 추가 DC)
  if (isNear) for (const j of junctions) for (const { wi, i } of j.arms) {
    const r = ways[wi]; if (r.w < 6 || r.bridge || r.rbt) continue;
    for (const dir of [-1, 1]) {
      const k = i + dir; if (k < 0 || k >= r.pts.length) continue;
      let dx = r.pts[k][0] - j.x, dz = r.pts[k][1] - j.z;
      const len = Math.hypot(dx, dz), at = j.R + 1.2, dLen = Math.min(12.2, len - at - 1);
      if (dLen < 3.6) continue;
      dx /= len; dz /= len;
      const rx = dz, rz = -dx, hw = r.w * 0.5, dy = ROAD_Y[r.c] + 0.025;
      const ha = (!r.oneway || dir < 0) && dLen >= 6 ? 1 : 0;
      const p0x = j.x + dx * at, p0z = j.z + dz * at, p1x = j.x + dx * (at + dLen), p1z = j.z + dz * (at + dLen);
      const v = (x, z, u, wv) => roadB.v(x, heightAt(x, z) + dy, z, 0, 1, 0, hw / 30, r.oneway ? 1 : 0, ha, u, wv, 2);
      const a = v(p0x - rx * hw, p0z - rz * hw, -hw, 0), b = v(p0x + rx * hw, p0z + rz * hw, hw, 0);
      const c2 = v(p1x + rx * hw, p1z + rz * hw, hw, dLen), d = v(p1x - rx * hw, p1z - rz * hw, -hw, dLen);
      roadB.tri(a, b, c2, 0, 1, 0); roadB.tri(a, c2, d, 0, 1, 0);
    }
  }

  // ── 나무 (Near LOD, 청크 범위 내 10m 격자 샘플링) ──
  const trees0 = [], trees1 = [];
  if (isNear && (activeTile || OV)) {
    const cell = G ? (G.cell || 10) : 10;
    const cx0 = ch.tx * CHUNK_SIZE, cz0 = ch.tz * CHUNK_SIZE;
    const gX0 = G ? G.x0 : cx0, gZ0 = G ? G.z0 : cz0;
    const gNx = G ? G.nx : Math.ceil(CHUNK_SIZE / cell);
    const gNz = G ? G.nz : Math.ceil(CHUNK_SIZE / cell);
    const i0 = Math.max(0, Math.floor((cx0 - gX0) / cell));
    const i1 = Math.min(gNx - 1, Math.floor((cx0 + CHUNK_SIZE - gX0) / cell));
    const j0 = Math.max(0, Math.floor((cz0 - gZ0) / cell));
    const j1 = Math.min(gNz - 1, Math.floor((cz0 + CHUNK_SIZE - gZ0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const gx = gX0 + i * cell, gz = gZ0 + j * cell;
      const cv = coverAt(gx, gz);
      const r = rnd(i, j);
      if (!(cv === 1 && r < 0.36 || cv === 2 && r < 0.12 || cv === 5 && r < 0.05)) continue;
      const x = gx + (rnd(j, i) - 0.5) * 9;
      const z = gz + (rnd(i + 7, j) - 0.5) * 9;
      if (x < cx0 || x >= cx0 + CHUNK_SIZE || z < cz0 || z >= cz0 + CHUNK_SIZE) continue;
      if (inLandmarkPlaza(x, z)) continue;
      if (onRoad(x, z, 2.0)) continue;
      let hitB = false;
      for (const b of coll) {
        if (x < b.x0 - 1.5 || x > b.x1 + 1.5 || z < b.z0 - 1.5 || z > b.z1 + 1.5) continue;
        if (pointInPoly(x, z, b.pts)) { hitB = true; break; }
      }
      if (hitB) continue;
      const y = heightAt(x, z);
      if (y > 560 && rnd(i, j + 3) < 0.6) continue;
      const kind = cv === 1 ? (rnd(i + 1, j) < 0.55 ? 0 : 1) : 1;
      const hgt = cv === 1 ? 10 + rnd(i, j + 1) * 8 : 6.5 + rnd(i, j + 1) * 5;
      const arr = kind ? trees1 : trees0;
      arr.push(x, y, z, hgt, rnd(i + 2, j) * 6.28);
    }
  }

  const transfers = [];
  const n0 = trees0.length / 5;
  const n1 = trees1.length / 5;
  const totalTrees = n0 + n1;
  let trees0Mats = null, trees1Mats = null, treeBs = null;
  if (totalTrees > 0) {
    let tx0 = Infinity, ty0 = Infinity, tz0 = Infinity;
    let tx1 = -Infinity, ty1 = -Infinity, tz1 = -Infinity;
    const fillKind = (src, count) => {
      if (!count) return null;
      const mats = new Float32Array(count * 16);
      for (let k = 0; k < count; k++) {
        const o = k * 5;
        const x = src[o], y = src[o + 1], z = src[o + 2], h = src[o + 3], rot = src[o + 4];
        const c = Math.cos(rot), sn = Math.sin(rot);
        const m = k * 16;
        mats[m] = c * h; mats[m + 2] = -sn * h; mats[m + 5] = h;
        mats[m + 8] = sn * h; mats[m + 10] = c * h;
        mats[m + 12] = x; mats[m + 13] = y; mats[m + 14] = z; mats[m + 15] = 1;
        const pad = h * 0.65 + 2;
        if (x - pad < tx0) tx0 = x - pad; if (x + pad > tx1) tx1 = x + pad;
        if (y - h * 0.15 < ty0) ty0 = y - h * 0.15; if (y + h + 2 > ty1) ty1 = y + h + 2;
        if (z - pad < tz0) tz0 = z - pad; if (z + pad > tz1) tz1 = z + pad;
      }
      transfers.push(mats.buffer);
      return mats;
    };
    trees0Mats = fillKind(trees0, n0);
    trees1Mats = fillKind(trees1, n1);
    const cx = (tx0 + tx1) * 0.5, cy = (ty0 + ty1) * 0.5, cz = (tz0 + tz1) * 0.5;
    treeBs = [cx, cy, cz, Math.hypot(tx1 - cx, ty1 - cy, tz1 - cz)];
  }

  // 도로 세그먼트 (운전/스폰 스냅용, Near LOD)
  const roadSegs = isNear ? ways.filter(w => w.c <= 7).map(({ c, w, bridge, pts, sidewalkRuns }) => ({ c, w, bridge, pts, sidewalkRuns })) : null;

  return {
    result: {
      tx: ch.tx, tz: ch.tz, lod,
      wall: wallB.pack(transfers),
      det: detB.pack(transfers),
      glass: glassB.pack(transfers),
      shop: shopB.pack(transfers),
      road: roadB.pack(transfers),
      water: waterB.pack(transfers),
      line: null,
      trees0Mats, trees1Mats, treeBs,
      coll: isNear ? coll : null,
      roadSegs,
    },
    transfers,
  };
}

self.onmessage = e => {
  const msg = e.data;
  if (msg.type === 'init') {
    G = msg.grid;
    if (msg.overviewBuf) {
      OV = decodeTerrainOverview(msg.overviewBuf);
    }
    if (msg.hanBridges) setHanBridges(msg.hanBridges);
    self.postMessage({ type: 'ready' });
    return;
  }
  if (msg.type === 'buildTerrain') {
    try {
      const { result, transfers } = buildTerrainTileMesh(msg.demBuf);
      self.postMessage({ type: 'builtTerrain', id: msg.id, key: msg.key, ...result }, transfers);
    } catch (err) {
      self.postMessage({ type: 'error', id: msg.id, key: msg.key, message: err.message });
    }
    return;
  }
  if (msg.type === 'build') {
    try {
      activeTile = msg.demBuf ? decodeTerrainTile(msg.demBuf) : null;
      const { result, transfers } = buildChunkMesh(msg.buffer, msg.lod);
      activeTile = null;
      self.postMessage({ type: 'built', id: msg.id, key: msg.key, ...result }, transfers);
    } catch (err) {
      activeTile = null;
      self.postMessage({ type: 'error', id: msg.id, key: msg.key, message: err.message });
    }
  }
};
