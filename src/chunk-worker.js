// Web Worker: 500m 바이너리 청크 & 1000m 타일형 DEM 오프스레드 지오메트리 빌더 (Zero-copy Transferable · 무의존 경량 코어)
import earcut from './earcut.js';
import {
  CHUNK_SIZE, TERRAIN_TILE_SIZE, decodeChunk, decodeTerrainTile, decodeTerrainOverview,
  BFLAG_FILL, BFLAG_GLASS, RFLAG_BRIDGE, RFLAG_ONEWAY, RFLAG_BUSLANE,
  ROOF_PALETTE, unpackRoofIndex, COVER_COL, groundMottle,
} from './chunk-format.js';
import { bboxTouchesHanBridges, splitPolylineOutsideHanWater } from './han-geo.js';

let G = null;
let OV = null;
let activeTile = null;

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
const WHITE = [0.86, 0.86, 0.86];
const BUSRED = lin([0.62, 0.22, 0.20]);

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
function wq(B, xa, za, xb, zb, y0, y1, nx, nz, r, g, b, d) {
  const a = B.v(xa, y0, za, nx, 0, nz, r, g, b, 0.06, 0.06, d), c = B.v(xb, y0, zb, nx, 0, nz, r, g, b, 0.06, 0.06, d);
  const e = B.v(xb, y1, zb, nx, 0, nz, r, g, b, 0.06, 0.06, d), f = B.v(xa, y1, za, nx, 0, nz, r, g, b, 0.06, 0.06, d);
  B.tri(a, c, e, nx, 0, nz); B.tri(a, e, f, nx, 0, nz);
}

// (ux,uz): 폭 w 방향 단위 벡터(기본 x축). d는 그에 수직(v=(-uz,ux)) 방향 — [T40] 회전 옥탑용
function box(B, cx, y, cz, w, h, d, c, ux = 1, uz = 0) {
  const vx = -uz, vz = ux, hw = w / 2, hd = d / 2, y1 = y + h;
  const X = (a, b) => cx + a * ux + b * vx, Z = (a, b) => cz + a * uz + b * vz;
  const F = [[-hw, hd, hw, hd, vx, vz], [hw, hd, hw, -hd, ux, uz], [hw, -hd, -hw, -hd, -vx, -vz], [-hw, -hd, -hw, hd, -ux, -uz]];
  for (const [la, lb, ma, mb, nx, nz] of F) {
    wq(B, X(la, lb), Z(la, lb), X(ma, mb), Z(ma, mb), y, y1, nx, nz, c[0], c[1], c[2]);
  }
  const g = c.map(v => v * 0.8);
  const a = B.v(X(-hw, -hd), y1, Z(-hw, -hd), 0, 1, 0, ...g, 0.06, 0.06);
  const b = B.v(X(hw, -hd), y1, Z(hw, -hd), 0, 1, 0, ...g, 0.06, 0.06);
  const e = B.v(X(hw, hd), y1, Z(hw, hd), 0, 1, 0, ...g, 0.06, 0.06);
  const f = B.v(X(-hw, hd), y1, Z(-hw, hd), 0, 1, 0, ...g, 0.06, 0.06);
  B.tri(a, b, e, 0, 1, 0); B.tri(a, e, f, 0, 1, 0);
}

// [BLDG-A] 상가 1층 차양(어닝) — 절차적 추정(실측 아님, 상가 유무·색 미확인): 길가 shop 띠의 간판 아래(y)에서 o m 돌출, 끝 0.4m 처짐(윗면+밑면), 색은 그 면 간판색
function awning(B, xa, za, xb, zb, nx, nz, y, o, c) {
  const s = [[xa, y, za], [xb, y, zb], [xb + nx * o, y - 0.4, zb + nz * o], [xa + nx * o, y - 0.4, za + nz * o]];
  for (const [n, f] of [[[nx * 0.4, o, nz * 0.4], 1], [[-nx * 0.4, -o, -nz * 0.4], 0.5]]) { const [a, b, e, g] = s.map(q => B.v(...q, ...n, ...c.map(v => v * f), 0.06, 0.06, 2)); B.tri(a, b, e, ...n); B.tri(a, e, g, ...n); }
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

function ribbon(B, P, w, dy, col, off, uvScale = 0, detail = 0) {
  const n = P.length, hw = w * 0.5;
  let prev = -1;
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const nx = -dz, nz = dx;
    const lx = P[i][0] + nx * (off + hw), lz = P[i][1] + nz * (off + hw);
    const rx = P[i][0] + nx * (off - hw), rz = P[i][1] + nz * (off - hw);
    const lu = uvScale ? lx * uvScale : 0.06, lv = uvScale ? lz * uvScale : 0.06;
    const ru = uvScale ? rx * uvScale : 0.06, rv = uvScale ? rz * uvScale : 0.06;
    const l = B.v(lx, heightAt(lx, lz) + dy, lz, 0, 1, 0, col[0], col[1], col[2], lu, lv, detail);
    const r = B.v(rx, heightAt(rx, rz) + dy, rz, 0, 1, 0, col[0], col[1], col[2], ru, rv, detail);
    const cy = heightAt(P[i][0], P[i][1]) + dy;
    const P3 = B.p, my = (P3[l * 3 + 1] + P3[r * 3 + 1]) * 0.5;
    if (cy > my) { P3[l * 3 + 1] += cy - my; P3[r * 3 + 1] += cy - my; }
    if (prev >= 0) { B.tri(prev, prev + 1, l, 0, 1, 0); B.tri(prev + 1, r, l, 0, 1, 0); }
    prev = l;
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

// [BLDG-B] 중심 (x,z), 축 (ux,uz) 방향 반폭 a · 수직 반깊이 b 회전 사각형 꼭짓점 [x0,z0,…] (4점)
function rect4(x, z, a, b, ux, uz) {
  const R = [];
  for (const [s, t] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) R.push(x + s * a * ux - t * b * uz, z + s * a * uz + t * b * ux);
  return R;
}

function buildChunkMesh(buf, lod) {
  const isNear = lod === 'near';
  const ch = decodeChunk(buf);
  const noWallDetail = 10000;
  const wallB = new GeoBuf(noWallDetail), glassB = new GeoBuf(), shopB = new GeoBuf();
  const detB = new GeoBuf(noWallDetail); // [T46] 근거리 전용 디테일(발코니·코어 옥탑·물탱크·실외기) — 청크 거리로 숨김
  const roadB = new GeoBuf(0), waterB = new GeoBuf(), lineB = new GeoBuf();
  const street = isNear ? makeRoadIndex(ch.roads, 4) : null;
  const mainSt = isNear ? makeRoadIndex(ch.roads, 3) : null; // [T53] 다세대 상가 띠는 c≤3 도로변 위주
  const onRoad = isNear ? makeRoadIndex(ch.roads, 7) : null;
  const coll = [];
  // [BLDG-B] 설치점이 모두 도로 밖이고 어느 건물 풋프린트(자기 포함)에도 안 들어가는지 — 캐노피·게양대 생략 판정
  const free = R => { for (let i = 0; i < R.length; i += 2) if (onRoad(R[i], R[i + 1]) || ch.buildings.some(o => pointInPoly(R[i], R[i + 1], o.pts))) return 0; return 1; };

  // ── 건물 ──
  // [BLDG-A4] 건물 풋프린트 25m 격자 — 차양 끝·간판 모서리가 (맞벽 이웃 포함) 다른 건물 안이면 생략
  const bg = new Map(), inB = (x, z, S) => (bg.get(Math.floor(x / 25) * 1e5 + Math.floor(z / 25)) || []).some(Q => Q !== S && insideWithMargin(Q, Q.length >> 1, x, z, 0));
  if (isNear) for (const { pts: Q } of ch.buildings) {
    const X = Q.filter((_, i) => !(i & 1)), Z = Q.filter((_, i) => i & 1);
    for (let i = Math.floor(Math.min(...X) / 25); i <= Math.max(...X) / 25; i++) for (let j = Math.floor(Math.min(...Z) / 25), k; j <= Math.max(...Z) / 25; j++) (bg.get(k = i * 1e5 + j) || bg.set(k, []).get(k)).push(Q);
  }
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

    let per = 0, cano = k === 4 || k === 7; // [BLDG-B] cano: 학교·공공 현관 캐노피 1회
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
          if (k === 3) { // [BLDG-A] 상업 길가 면: 면 해시 70% 차양(간판색) · 4~8층·≤5각 외곽 20%는 길가 면마다 옥상 가장자리 간판 틀(철골 다리 2 + 무창 단색 판) — 절차적 추정
            const ah = rnd(Math.round(mz * 3), Math.round(mx * 3)), w = Math.min(L * 0.6, 8), ux = dx / L, uz = dz / L, px = mx - nx * 0.6, pz = mz - nz * 0.6;
            // [BLDG-A3] 차양 끝선(양끝·중앙)이 차도 0.5m 안·어느 건물(자기·맞벽 이웃) 풋프린트 안이면 생략. 높이는 끝 지면 최고점 +2.4m(끝 밑면) 이상으로 올리되 shop 띠 위로 넘으면 생략
            let ag = -1e9; const ao = 0.6 + ah * 0.43, ax = xi + ux * 0.4, az = zi + uz * 0.4, bx = xj - ux * 0.4, bz = zj - uz * 0.4;
            const aok = [[ax, az], [bx, bz], [mx, mz]].every(([x, z]) => (x += nx * ao, z += nz * ao, ag = Math.max(ag, heightAt(x, z)), !street(x, z, 0.5) && !inB(x, z))), ay = Math.max(st - 1.2, ag + 2.8);
            if (ah < 0.7 && aok && ay < st) awning(detB, ax, az, bx, bz, nx, nz, ay, ao, sc);
            // [BLDG-A3] 간판: 판 네 모서리(다리 바깥 모서리 포함)가 지붕 안일 때만
            if (h >= 12 && h < 26 && n < 6 && r2 > 0.8 && [-0.5, 0.5].every(a => [-0.1, 0.1].every(b => (b = [px + ux * w * a - uz * b, pz + uz * w * a + ux * b], insideWithMargin(P, n, ...b, 0) && !inB(...b, P))))) { box(detB, px, top + 0.8, pz, w, 2.4, 0.2, sc, ux, uz); for (const f of [-0.4, 0.4]) box(detB, px + ux * w * f, top, pz + uz * w * f, 0.15, 0.8, 0.15, AC_COL); }
          }
        }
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
          // 밑면(그림자 받는 처마): 벽~돌출 끝
          const e = detB.v(xi, y0, zi, 0, -1, 0, br * 0.6, bg * 0.6, bb * 0.6, 0.06, 0.06, 2), g = detB.v(xj, y0, zj, 0, -1, 0, br * 0.6, bg * 0.6, bb * 0.6, 0.06, 0.06, 2);
          const a2 = detB.v(xi + ox, y0, zi + oz, 0, -1, 0, br * 0.6, bg * 0.6, bb * 0.6, 0.06, 0.06, 2), b2 = detB.v(xj + ox, y0, zj + oz, 0, -1, 0, br * 0.6, bg * 0.6, bb * 0.6, 0.06, 0.06, 2);
          detB.tri(e, b2, g, 0, -1, 0); detB.tri(e, a2, b2, 0, -1, 0);
        }
      }
      if (cano && detailFacade && L >= 12) {
        // [BLDG-B] 학교·공공 정면 현관 캐노피(절차적 추정 — 실측 아님): 도로(외벽 4.5m 앞 ±2m — 사이에 부속 건물 끼지 않게)에 바로 면한 12m+ 첫 변 중앙, 1층 층고선(지면 2.6m 이상) 돌출 판 5×3m
        //   판(외벽 0.1~2.9m 앞 사각형)이 도로·건물에 걸리면 생략하고 다음 변 시도. 밑면 사각형 별도(아래에서 보이게)
        const qx = (xi + xj) / 2 + nx * 1.5, qz = (zi + zj) / 2 + nz * 1.5, ux = dx / L, uz = dz / L;
        if (onRoad(qx + nx * 3, qz + nz * 3, 2) && free(rect4(qx, qz, 2.5, 1.4, ux, uz))) {
          const cy = Math.max(gc + floorA, heightAt(qx, qz) + 2.6), R = rect4(qx, qz, 2.5, 1.5, ux, uz), q = [0, 2, 4, 6].map(i => detB.v(R[i], cy, R[i + 1], 0, -1, 0, ...AC_COL, 0.06, 0.06));
          cano = 0; box(detB, qx, cy, qz, 5, 0.3, 3, AC_COL, ux, uz); detB.tri(q[0], q[1], q[2], 0, -1, 0); detB.tri(q[0], q[2], q[3], 0, -1, 0);
          // [BLDG-B] 공공(k=7) 국기 게양대 3본(절차적 추정): 캐노피 옆(변 방향 3.3~5.5m) 외벽 3m 앞, 0.15m 기둥 9m — 도로·건물 위 기둥은 생략, 밑면은 제자리 지반
          if (k > 4) for (let f = 3; f < 6; f++) { const px = qx + ux * f * 1.1 + nx * 1.5, pz = qz + uz * f * 1.1 + nz * 1.5; if (free([px, pz])) box(detB, px, heightAt(px, pz), pz, 0.15, 9, 0.15, AC_COL); }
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

    // [BLDG-B] 일반 교회 첨탑(절차적 추정 — 실측 아님): 소형 종교 건물(k=5) 일부(해시)만 중심~꼭짓점0 중간에 첫 변 방향 사각 탑(wallB 실루엣) + 근거리 십자가(detB)
    if (k === 5 && !isFill && !glass && h >= 6 && h < 25 && r2 < 0.6) {
      const tx = (cx + P[0]) / 2, tz = (cz + P[1]) / 2, th = 4 + h * 0.3, el = Math.hypot(P[2] - P[0], P[3] - P[1]) || 1, ux = (P[2] - P[0]) / el, uz = (P[3] - P[1]) / el; // 탑 3.2m각·높이 6~11m
      if (insideWithMargin(P, n, tx, tz, 2.3)) { // 회전 모서리(반대각선 2.26m)까지 지붕 안
        box(wallB, tx, top, tz, 3.2, th, 3.2, wc, ux, uz);
        if (isNear) {
          box(detB, tx, top + th, tz, 0.3, 3.4, 0.3, AC_COL); box(detB, tx, top + th + 2.1, tz, 1.7, 0.3, 0.3, AC_COL, ux, uz); // 십자가: 실외기 백색 재사용
          // 탑 충돌체(물탱크와 같은 형식, bbox는 반대각선 2.26m 이상인 2.3m): 위에서 내려오면 탑 꼭대기 착지, 옥상에서 걸으면 막힘
          coll.push({ pts: rect4(tx, tz, 1.6, 1.6, ux, uz), x0: tx - 2.3, z0: tz - 2.3, x1: tx + 2.3, z1: tz + 2.3, top: top + th });
        }
      }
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

  // 교차로 탐지 (Near LOD만)
  let nearJ = () => false;
  const junctions = [];
  if (isNear) {
    const nk = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2);
    const node = new Map();
    ways.forEach((r, wi) => {
      if (r.c > 4) return;
      r.pts.forEach((p, i) => {
        const k = nk(p[0], p[1]);
        let o = node.get(k); if (!o) node.set(k, o = { x: p[0], z: p[1], arms: [] });
        o.arms.push({ wi, i });
      });
    });
    for (const o of node.values()) {
      let deg = 0;
      for (const { wi, i } of o.arms) deg += (i > 0) + (i < ways[wi].pts.length - 1);
      if (deg < 3) continue;
      o.R = 0;
      for (const { wi } of o.arms) o.R = Math.max(o.R, ways[wi].w * 0.5);
      junctions.push(o);
    }
    const jgrid = new Map(), JG = 40;
    for (const j of junctions) {
      const k = Math.floor(j.x / JG) * 100003 + Math.floor(j.z / JG);
      (jgrid.get(k) || jgrid.set(k, []).get(k)).push(j);
    }
    nearJ = (x, z) => {
      const gi = Math.floor(x / JG), gj = Math.floor(z / JG);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++)
        for (const j of jgrid.get((gi + a) * 100003 + gj + b) || [])
          if (Math.hypot(j.x - x, j.z - z) < j.R + 4) return true;
      return false;
    };
  }

  const roadStep = isNear ? 3 : 12;
  for (const r of ways) {
    if (!isNear && r.c > 2 && r.c !== 8) continue;
    const c = r.c, w = r.w, pts = r.pts;
    const P = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
      const m = Math.max(1, Math.ceil(L / roadStep));
      for (let k = 1; k <= m; k++) P.push([ax + (bx - ax) * k / m, az + (bz - az) * k / m]);
    }
    if (P.length < 2) continue;
    const targetB = c === 8 ? waterB : roadB;
    // Assembly lawn footway (OSM 877227638) has no surveyed surface tag.
    // Use the existing neutral walkway tint instead of the generic dirt-track tint.
    const assemblyWalk = ch.tx === -12 && ch.tz === 7 && c === 7 &&
      pts.every(([x, z]) => x >= -5545 && x <= -5503 && z >= 3886 && z <= 3901);
    ribbon(targetB, P, w, ROAD_Y[c], lin(ROAD_COL[assemblyWalk ? 6 : c]), 0, c === 8 ? 0 : 0.2);

    if (!isNear || c > 4 || r.bridge) continue;
    const sw = c <= 1 ? 4 : c <= 3 ? 3 : 1.8;
    const runs = []; let run = [];
    for (const p of P) {
      if (nearJ(p[0], p[1])) { if (run.length > 1) runs.push(run); run = []; }
      else run.push(p);
    }
    if (run.length > 1) runs.push(run);
    if (c === 1 || c === 2) r.sidewalkRuns = runs;
    for (const q of runs) {
      ribbon(roadB, q, sw, ROAD_Y[c] + 0.12, SIDE, w / 2 + sw / 2, 0.2, 1);
      ribbon(roadB, q, sw, ROAD_Y[c] + 0.12, SIDE, -(w / 2 + sw / 2), 0.2, 1);
    }
    if (c <= 3 && w >= 9) {
      if (r.bus) for (const q of runs) {
        if (r.oneway) ribbon(lineB, q, 3.1, ROAD_Y[c] + 0.02, BUSRED, -(w / 2 - 2.2));
        else if (w >= 14) { ribbon(lineB, q, 3.1, ROAD_Y[c] + 0.02, BUSRED, 1.85); ribbon(lineB, q, 3.1, ROAD_Y[c] + 0.02, BUSRED, -1.85); }
      }
      for (const q of runs) {
        if (!r.oneway) {
          ribbon(lineB, q, 0.15, ROAD_Y[c] + 0.03, [0.85, 0.62, 0.05], 0.15);
          ribbon(lineB, q, 0.15, ROAD_Y[c] + 0.03, [0.85, 0.62, 0.05], -0.15);
        }
        ribbon(lineB, q, 0.18, ROAD_Y[c] + 0.03, WHITE, w / 2 - 0.6);
        ribbon(lineB, q, 0.18, ROAD_Y[c] + 0.03, WHITE, -(w / 2 - 0.6));
      }
      const offs = [];
      if (r.oneway) {
        const nl = Math.max(1, Math.round((w - 1.2) / 3.2)), lw = (w - 1.2) / nl;
        for (let l = 1; l < nl; l++) offs.push(-(w / 2 - 0.6) + l * lw);
      } else {
        const lanes = Math.max(1, Math.floor((w / 2 - 0.6) / 3.2));
        for (let l = 1; l < lanes; l++) offs.push(l * 3.2, -l * 3.2);
      }
      for (const o of offs)
        for (let i = 0; i + 1 < P.length; i += 2)
          if (!nearJ(P[i][0], P[i][1])) ribbon(lineB, [P[i], P[i + 1]], 0.15, ROAD_Y[c] + 0.03, WHITE, o);
    }
  }

  // 횡단보도 & 정지선 (Near LOD)
  if (isNear) {
    for (const j of junctions) {
      for (const { wi, i } of j.arms) {
        const r = ways[wi]; if (r.w < 6 || r.bridge) continue;
        for (const dir of [-1, 1]) {
          const k = i + dir; if (k < 0 || k >= r.pts.length) continue;
          let dx = r.pts[k][0] - j.x, dz = r.pts[k][1] - j.z;
          const len = Math.hypot(dx, dz); if (len < j.R + 6) continue;
          dx /= len; dz /= len; const nx = -dz, nz = dx, at = j.R + 3.5;
          const qx = j.x + dx * at, qz = j.z + dz * at;
          for (let o = -r.w / 2 + 0.6; o <= r.w / 2 - 0.6; o += 1.0) {
            const cx = qx + nx * o, cz = qz + nz * o;
            ribbon(lineB, [[cx - dx * 1.5, cz - dz * 1.5], [cx + dx * 1.5, cz + dz * 1.5]], 0.5, ROAD_Y[r.c] + 0.04, WHITE, 0);
          }
          const sx = j.x + dx * (at + 2.8), sz = j.z + dz * (at + 2.8), e = r.w / 2 - 0.3;
          if (r.oneway) {
            if (dir < 0) ribbon(lineB, [[sx + nx * e, sz + nz * e], [sx - nx * e, sz - nz * e]], 0.45, ROAD_Y[r.c] + 0.04, WHITE, 0);
          } else if (r.w >= 9) {
            ribbon(lineB, [[sx - nx * 0.3, sz - nz * 0.3], [sx - nx * e, sz - nz * e]], 0.45, ROAD_Y[r.c] + 0.04, WHITE, 0);
          }
        }
      }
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
      const kind = cv === 1 ? (rnd(i + 1, j) < 0.6 ? 0 : 1) : 1;
      const hgt = cv === 1 ? 9 + rnd(i, j + 1) * 8 : 5 + rnd(i, j + 1) * 5;
      const arr = kind ? trees1 : trees0;
      arr.push(x, y - 0.6, z, hgt, kind ? hgt * 0.5 : hgt * 0.36, rnd(i + 2, j) * 6.28);
    }
  }

  const transfers = [];
  const n0 = trees0.length / 6;
  const n1 = trees1.length / 6;
  const totalTrees = n0 + n1;
  let trees0Mats = null, trees1Mats = null, trunkMats = null, treeBs = null;
  if (totalTrees > 0) {
    trunkMats = new Float32Array(totalTrees * 16);
    let tx0 = Infinity, ty0 = Infinity, tz0 = Infinity;
    let tx1 = -Infinity, ty1 = -Infinity, tz1 = -Infinity;
    const fillKind = (src, count, kind, trunkOffset) => {
      if (!count) return null;
      const mats = new Float32Array(count * 16);
      for (let k = 0; k < count; k++) {
        const o = k * 6;
        const x = src[o], y = src[o + 1], z = src[o + 2], h = src[o + 3], rad = src[o + 4], rot = src[o + 5];
        const c = Math.cos(rot), sn = Math.sin(rot);
        const sy = kind ? h * 0.42 : h * 0.8;
        const py = y + h * 0.25;
        const m = k * 16;
        mats[m] = c * rad; mats[m + 2] = -sn * rad; mats[m + 5] = sy;
        mats[m + 8] = sn * rad; mats[m + 10] = c * rad;
        mats[m + 12] = x; mats[m + 13] = py; mats[m + 14] = z; mats[m + 15] = 1;

        const tm = (trunkOffset + k) * 16;
        const tsy = h * 0.35;
        trunkMats[tm] = c * 1.6; trunkMats[tm + 2] = -sn * 1.6; trunkMats[tm + 5] = tsy;
        trunkMats[tm + 8] = sn * 1.6; trunkMats[tm + 10] = c * 1.6;
        trunkMats[tm + 12] = x; trunkMats[tm + 13] = y; trunkMats[tm + 14] = z; trunkMats[tm + 15] = 1;

        const pad = rad * 1.6 + 2;
        if (x - pad < tx0) tx0 = x - pad; if (x + pad > tx1) tx1 = x + pad;
        if (y < ty0) ty0 = y; if (y + h + 4 > ty1) ty1 = y + h + 4;
        if (z - pad < tz0) tz0 = z - pad; if (z + pad > tz1) tz1 = z + pad;
      }
      transfers.push(mats.buffer);
      return mats;
    };
    trees0Mats = fillKind(trees0, n0, 0, 0);
    trees1Mats = fillKind(trees1, n1, 1, n0);
    transfers.push(trunkMats.buffer);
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
      line: lineB.pack(transfers),
      trees0Mats, trees1Mats, trunkMats, treeBs,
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
