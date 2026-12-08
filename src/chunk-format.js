// Seoul World RPG 500m×500m 바이너리 청크 & HLOD 코덱 (Node 빌더 / 브라우저 워커 공용)
export const CHUNK_SIZE = 500;
export const CHUNK_MAGIC = 0x554f4553; // 'SEOU'
export const CHUNK_VERSION = 1;
export const HLOD_MAGIC = 0x444f4c48;  // 'HLOD'
export const QUANT = 10; // 0.1 m 양자화 (Int16 범위: ±3276.7 m)

export const BFLAG_FILL = 1;
export const BFLAG_GLASS = 2;
export const BFLAG_ROOF_SHIFT = 2;
export const BFLAG_ROOF_MASK = 0xFC; // bits 2..7 (6-bit palette index, 0 = legacy default)

// Worker collision output: proceduralFacade is independent of encoded building flags.
export const FACADE_PILOTI = 1;
export const FACADE_GABLE = 2;
export const FACADE_HIP = 4;
export const RFLAG_BRIDGE = 1;
export const RFLAG_ONEWAY = 2;
export const RFLAG_BUSLANE = 4;

// 서울 옥상 대표색 팔레트 (sRGB 0..1, index 0 = v1 레거시 기본값)
export const ROOF_PALETTE = [
  null,                    // 0: legacy default (v1 backward-compatible)
  [0.176, 0.431, 0.341],   // 1: #2d6e57 서울 대표 녹색 우레탄 방수
  [0.227, 0.478, 0.388],   // 2: #3a7a63 풍화 녹색 우레탄 방수
  [0.541, 0.553, 0.561],   // 3: #8a8d8f 노출 콘크리트 회색
  [0.651, 0.659, 0.667],   // 4: #a6a8aa 밝은 콘크리트 슬래브
  [0.361, 0.376, 0.400],   // 5: #5c6066 짙은 아스팔트·콘크리트 옥상
  [0.549, 0.333, 0.259],   // 6: #8c5542 적갈색·테라코타 방수
  [0.659, 0.600, 0.510],   // 7: #a89982 베이지·황토 자갈
  [0.196, 0.212, 0.235],   // 8: #32363c 한옥 먹기와
  [0.302, 0.376, 0.451],   // 9: #4d6073 청회색 징크·금속 지붕
  [0.604, 0.639, 0.678],   // 10: #9aa3ad 은회색 고층 설비 데크
  [0.231, 0.412, 0.596],   // 11: #3b6998 청색 우레탄·공업 강판
  [0.310, 0.435, 0.333],   // 12: #4f6f55 옥상 조경·올리브 그린
  [0.451, 0.431, 0.408],   // 13: #736e68 어두운 석재·모르타르
  [0.710, 0.690, 0.655],   // 14: #b5b0a7 밝은 고층 콘크리트
  [0.380, 0.267, 0.227],   // 15: #61443a 짙은 갈색 기와·싱글
];

export function packRoofFlags(baseFlags, roofIdx) {
  const idx = Math.max(0, Math.min(63, roofIdx | 0));
  return (baseFlags & 0x03) | ((idx << BFLAG_ROOF_SHIFT) & BFLAG_ROOF_MASK);
}

// [BLDG-C21b] 워커(src/chunk-worker.js)와 HLOD 후처리(scripts/recolor-hlod.mjs)가 함께 쓰는 건물 해시·절차적 유리 판정 — 정의는 여기 한 곳(5차 재리뷰 important 1: 후처리가 BFLAG_GLASS만 보고 이 판정을 빠뜨려 HLOD 2,040블록 외벽색 불일치)
export function rnd(a, b) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663), 2654435761);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// 유리 외벽: 데이터 플래그 또는 용도·높이·두 번째 해시 r2 = rnd(round(cz·5), round(cx·2))(cx·cz = 풋프린트 꼭짓점 평균). 궁궐 문·fill 예외는 호출 쪽
export const procGlass = (flags, k, h, r2) => !!(flags & BFLAG_GLASS) || (k === 3 && h >= 20 && r2 < 0.75) || (k !== 1 && k !== 2 && h >= 40 && r2 < 0.6) || (k === 7 && h >= 20 && r2 < 0.3);

export function unpackRoofIndex(flags) {
  return (flags & BFLAG_ROOF_MASK) >>> BFLAG_ROOF_SHIFT;
}

export function nearestRoofPaletteIndex(r, g, b) {
  const r0 = Number.isFinite(r) ? r : 0;
  const g0 = Number.isFinite(g) ? g : 0;
  const b0 = Number.isFinite(b) ? b : 0;
  const scale = (r0 > 1 || g0 > 1 || b0 > 1) ? (1 / 255) : 1;
  const sr = Math.max(0, Math.min(1, r0 * scale));
  const sg = Math.max(0, Math.min(1, g0 * scale));
  const sb = Math.max(0, Math.min(1, b0 * scale));
  let bestIdx = 3;
  let bestDist = Infinity;
  for (let i = 1; i < ROOF_PALETTE.length; i++) {
    const p = ROOF_PALETTE[i];
    const dr = sr - p[0], dg = sg - p[1], db = sb - p[2];
    const d = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
    if (d < bestDist) { bestDist = d; bestIdx = i; }
  }
  return bestIdx;
}


export function chunkOrigin(tx, tz) {
  return [tx * CHUNK_SIZE + CHUNK_SIZE * 0.5, tz * CHUNK_SIZE + CHUNK_SIZE * 0.5];
}

export function chunkCoords(x, z) {
  return [Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)];
}

export function chunkKey(tx, tz) {
  return tx + ',' + tz;
}

const clampI16 = v => Math.max(-32767, Math.min(32767, Math.round(v)));
const clampU16 = v => Math.max(0, Math.min(65535, Math.round(v)));

/**
 * Node/Browser 공용 청크 인코더
 * buildings: [{ h, k, flags, pts: [x0,z0,...] }]
 * roads:     [{ c, w, flags, pts: [x0,z0,...] }]
 */
export function encodeChunk(tx, tz, buildings, roads) {
  const [ox, oz] = chunkOrigin(tx, tz);
  let bytes = 20;
  for (const b of buildings) bytes += 6 + b.pts.length * 2;
  for (const r of roads) bytes += 6 + r.pts.length * 2;

  const buf = new ArrayBuffer(bytes);
  const dv = new DataView(buf);
  let o = 0;
  dv.setUint32(o, CHUNK_MAGIC, true); o += 4;
  dv.setUint16(o, CHUNK_VERSION, true); o += 2;
  dv.setInt16(o, tx, true); o += 2;
  dv.setInt16(o, tz, true); o += 2;
  dv.setUint16(o, buildings.length, true); o += 2;
  dv.setUint16(o, roads.length, true); o += 2;
  dv.setUint16(o, 0, true); o += 2;
  dv.setUint32(o, 0, true); o += 4;

  for (const b of buildings) {
    const nPts = b.pts.length >> 1;
    dv.setUint16(o, clampU16(b.h * 10), true); o += 2;
    dv.setUint8(o, b.k & 255); o += 1;
    dv.setUint8(o, b.flags & 255); o += 1;
    dv.setUint16(o, nPts, true); o += 2;
    for (let i = 0; i < b.pts.length; i += 2) {
      dv.setInt16(o, clampI16((b.pts[i] - ox) * QUANT), true); o += 2;
      dv.setInt16(o, clampI16((b.pts[i + 1] - oz) * QUANT), true); o += 2;
    }
  }

  for (const r of roads) {
    const nPts = r.pts.length >> 1;
    dv.setUint8(o, r.c & 255); o += 1;
    dv.setUint8(o, r.flags & 255); o += 1;
    dv.setUint16(o, clampU16(r.w * 10), true); o += 2;
    dv.setUint16(o, nPts, true); o += 2;
    for (let i = 0; i < r.pts.length; i += 2) {
      dv.setInt16(o, clampI16((r.pts[i] - ox) * QUANT), true); o += 2;
      dv.setInt16(o, clampI16((r.pts[i + 1] - oz) * QUANT), true); o += 2;
    }
  }
  return buf;
}

/**
 * 청크 디코더 (Web Worker 내 초고속 파싱)
 */
export function decodeChunk(buf) {
  const dv = new DataView(buf);
  let o = 0;
  const magic = dv.getUint32(o, true); o += 4;
  if (magic !== CHUNK_MAGIC) throw new Error('Invalid chunk magic: ' + magic.toString(16));
  const version = dv.getUint16(o, true); o += 2;
  const tx = dv.getInt16(o, true); o += 2;
  const tz = dv.getInt16(o, true); o += 2;
  const bCount = dv.getUint16(o, true); o += 2;
  const rCount = dv.getUint16(o, true); o += 2;
  o += 6; // reserved + flags

  const [ox, oz] = chunkOrigin(tx, tz);
  const invQ = 1 / QUANT;

  const buildings = new Array(bCount);
  for (let i = 0; i < bCount; i++) {
    const h = dv.getUint16(o, true) * 0.1; o += 2;
    const k = dv.getUint8(o); o += 1;
    const flags = dv.getUint8(o); o += 1;
    const nPts = dv.getUint16(o, true); o += 2;
    const pts = new Float32Array(nPts * 2);
    for (let j = 0; j < nPts * 2; j += 2) {
      pts[j] = ox + dv.getInt16(o, true) * invQ; o += 2;
      pts[j + 1] = oz + dv.getInt16(o, true) * invQ; o += 2;
    }
    buildings[i] = { h, k, flags, pts };
  }

  const roads = new Array(rCount);
  for (let i = 0; i < rCount; i++) {
    const c = dv.getUint8(o); o += 1;
    const flags = dv.getUint8(o); o += 1;
    const w = dv.getUint16(o, true) * 0.1; o += 2;
    const nPts = dv.getUint16(o, true); o += 2;
    const pts = new Float32Array(nPts * 2);
    for (let j = 0; j < nPts * 2; j += 2) {
      pts[j] = ox + dv.getInt16(o, true) * invQ; o += 2;
      pts[j + 1] = oz + dv.getInt16(o, true) * invQ; o += 2;
    }
    roads[i] = { c, flags, w, pts };
  }

  return { version, tx, tz, buildings, roads };
}

/**
 * 원거리 HLOD 스카이라인 블록 인코더/디코더 (2.5km~15km 단일 draw call)
 * blocks: [{ cx, cz, w, d, h, r, g, b, kind }]
 */
// [SENTINEL-11] 헤더 u16 flags bit0(HLOD_FLAG_YAW): kind 바이트 상위 5비트에 방위(0..π/2, 32단계) 패킹 — 회전 최소 외접 사각형 블록
export const HLOD_FLAG_YAW = 1;
const HLOD_YAW_STEPS = 32;
export function normalizeHlodYaw(w, d, yaw) {
  let a = yaw % Math.PI; if (a < 0) a += Math.PI;
  if (a >= Math.PI / 2) { a -= Math.PI / 2; const t = w; w = d; d = t; }
  let step = Math.round(a / (Math.PI / 2) * HLOD_YAW_STEPS);
  if (step >= HLOD_YAW_STEPS) { step = 0; const t = w; w = d; d = t; }
  return { w, d, step, yaw: step * (Math.PI / 2) / HLOD_YAW_STEPS };
}

export function encodeHLOD(blocks) {
  const withYaw = blocks.some(b => b.yaw !== undefined);
  const buf = new ArrayBuffer(12 + blocks.length * 24);
  const dv = new DataView(buf);
  let o = 0;
  dv.setUint32(o, HLOD_MAGIC, true); o += 4;
  dv.setUint16(o, CHUNK_VERSION, true); o += 2;
  dv.setUint16(o, withYaw ? HLOD_FLAG_YAW : 0, true); o += 2;
  dv.setUint32(o, blocks.length, true); o += 4;
  for (const b of blocks) {
    let w = b.w, d = b.d, kindByte = b.kind & 255;
    if (withYaw) {
      const n = normalizeHlodYaw(w, d, b.yaw || 0);
      w = n.w; d = n.d; kindByte = (b.kind & 7) | (n.step << 3);
    }
    dv.setFloat32(o, b.cx, true); o += 4;
    dv.setFloat32(o, b.cz, true); o += 4;
    dv.setFloat32(o, w, true); o += 4;
    dv.setFloat32(o, d, true); o += 4;
    dv.setFloat32(o, b.h, true); o += 4;
    dv.setUint8(o, b.r & 255); o += 1;
    dv.setUint8(o, b.g & 255); o += 1;
    dv.setUint8(o, b.b & 255); o += 1;
    dv.setUint8(o, kindByte); o += 1;
  }
  return buf;
}

export function decodeHLOD(buf) {
  const dv = new DataView(buf);
  let o = 0;
  if (dv.getUint32(o, true) !== HLOD_MAGIC) throw new Error('Invalid HLOD magic');
  const withYaw = !!(dv.getUint16(6, true) & HLOD_FLAG_YAW);
  o += 8;
  const count = dv.getUint32(o, true); o += 4;
  const out = new Array(count);
  for (let i = 0; i < count; i++) {
    const cx = dv.getFloat32(o, true); o += 4;
    const cz = dv.getFloat32(o, true); o += 4;
    const w = dv.getFloat32(o, true); o += 4;
    const d = dv.getFloat32(o, true); o += 4;
    const h = dv.getFloat32(o, true); o += 4;
    const r = dv.getUint8(o); o += 1;
    const g = dv.getUint8(o); o += 1;
    const b = dv.getUint8(o); o += 1;
    const kb = dv.getUint8(o); o += 1;
    out[i] = withYaw
      ? { cx, cz, w, d, h, r, g, b, kind: kb & 7, yaw: (kb >> 3) * (Math.PI / 2) / HLOD_YAW_STEPS }
      : { cx, cz, w, d, h, r, g, b, kind: kb, yaw: 0 };
  }
  return out;
}

// ── 2-Tier 타일형 DEM 코덱 (HDEM 1000m 타일 + HDEO 전역 개요) ──
export const TERRAIN_TILE_SIZE = 1000;
export const DEM_MAGIC = 0x4d454448;          // 'HDEM'
export const DEM_OVERVIEW_MAGIC = 0x4f454448; // 'HDEO'

// ── 지표 피복 팔레트 (선형 RGB · worker 근거리 타일과 메인 원거리 개요가 공유) ──
// [SENTINEL-14a] 시가지(0)·바위(6)가 정오 햇빛에서 sRGB ~0.80 백회색 평면으로 떠 보이던 문제:
// 노후 콘크리트·아스팔트 마당 톤으로 낮추고, 아래 groundMottle로 40m 저주파 얼룩을 더한다.
export const COVER_COL = [
  [0.43, 0.42, 0.39], // 0 시가지 (보도·마당·단지 공터)
  [0.25, 0.36, 0.20], // 1 숲
  [0.40, 0.55, 0.30], // 2 공원·잔디
  [0.30, 0.46, 0.58], // 3 물
  [0.42, 0.28, 0.16], // 4 초·중·고 운동장 마사토 흙
  [0.50, 0.55, 0.45], // 5 캠퍼스
  [0.46, 0.45, 0.42], // 6 바위·광장
  [0.50, 0.53, 0.44], // 7 서울대
];

function latticeHash(a, b, s) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663) ^ (s * 83492791), 2654435761);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function valueNoise(x, z, cell, s) {
  const fx = x / cell, fz = z / cell;
  const i = Math.floor(fx), j = Math.floor(fz);
  let u = fx - i, v = fz - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = latticeHash(i, j, s), b = latticeHash(i + 1, j, s);
  const c = latticeHash(i, j + 1, s), d = latticeHash(i + 1, j + 1, s);
  return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
}

// 시가지·광장 피복에만 세계 좌표 기반(타일 경계 연속) 얼룩을 곱한다. out=[r,g,b] 덮어쓰기.
// 밝기 0.84~1.06 (40m+110m 두 옥타브) + 일부 구역 잡초 녹색 기운(최대 22%).
export function groundMottle(cv, x, z, out) {
  if (cv !== 0 && cv !== 6) return out;
  const n = valueNoise(x, z, 40, 1) * 0.65 + valueNoise(x, z, 110, 2) * 0.35;
  const k = 0.84 + n * 0.22;
  const weed = Math.max(0, valueNoise(x, z, 60, 3) - 0.62) * (cv === 0 ? 0.58 : 0.25);
  out[0] = (out[0] * (1 - weed) + 0.33 * weed) * k;
  out[1] = (out[1] * (1 - weed) + 0.40 * weed) * k;
  out[2] = (out[2] * (1 - weed) + 0.26 * weed) * k;
  return out;
}

export function terrainTileCoords(x, z) {
  return [Math.floor(x / TERRAIN_TILE_SIZE), Math.floor(z / TERRAIN_TILE_SIZE)];
}

export function terrainTileKey(tx, tz) {
  return tx + ',' + tz;
}

function asDataView(buf) {
  return ArrayBuffer.isView(buf)
    ? new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
    : new DataView(buf);
}

/**
 * 1000m 타일형 DEM 인코더 (height_{tx}_{tz}.bin, 기본 n=105 → 33,091 B)
 * Header (16B LE): u32 magic('HDEM'), u16 version(1), i16 tx, i16 tz, u16 cell, u16 n, u16 halo
 * Payload: Int16Array(n*n) heights(0.1m) + Uint8Array(n*n) cover(0..7)
 */
export function encodeTerrainTile({ tx, tz, cell = 10, n = 105, halo = 2, heights, cover }) {
  const len = n * n;
  if (!heights || heights.length < len) throw new Error(`encodeTerrainTile: heights length ${heights?.length} < ${len}`);
  if (!cover || cover.length < len) throw new Error(`encodeTerrainTile: cover length ${cover?.length} < ${len}`);

  const buf = new ArrayBuffer(16 + len * 3);
  const dv = new DataView(buf);
  dv.setUint32(0, DEM_MAGIC, true);
  dv.setUint16(4, CHUNK_VERSION, true);
  dv.setInt16(6, tx, true);
  dv.setInt16(8, tz, true);
  dv.setUint16(10, cell, true);
  dv.setUint16(12, n, true);
  dv.setUint16(14, halo, true);

  let o = 16;
  for (let i = 0; i < len; i++, o += 2) {
    dv.setInt16(o, clampI16(heights[i] * QUANT), true);
  }
  const u8 = new Uint8Array(buf, 16 + len * 2, len);
  for (let i = 0; i < len; i++) u8[i] = cover[i] & 255;
  return buf;
}

// [BLDG-A9] DEM 타일·개요 공용: 같은 검사·같은 오류 문구(k: 'tile'/'overview', m: ''/' overview'), 헤더 H바이트 뒤 높이(Int16/QUANT)·피복(복사본) — 워커 번들 절감, 값 동일
function demBody(buf, H, magic, k, m, lenOf) {
  const dv = asDataView(buf);
  if (dv.byteLength < H) throw new Error(`Invalid DEM ${k}: too short`);
  const mg = dv.getUint32(0, true);
  if (mg !== magic) throw new Error(`Invalid DEM${m} magic: ` + mg.toString(16));
  const version = dv.getUint16(4, true);
  if (version !== CHUNK_VERSION) throw new Error(`Unsupported DEM${m} version: ` + version);
  const len = lenOf(dv);
  if (dv.byteLength < H + len * 3) throw new Error(`Truncated DEM ${k}: ${dv.byteLength} < ${H + len * 3}`);
  const heights = new Float32Array(len);
  for (let i = 0; i < len; i++) heights[i] = dv.getInt16(H + i * 2, true) / QUANT;
  return [dv, version, heights, new Uint8Array(dv.buffer, dv.byteOffset + H + len * 2, len).slice()];
}
export function decodeTerrainTile(buf) {
  const [dv, version, heights, cover] = demBody(buf, 16, DEM_MAGIC, 'tile', '', d => d.getUint16(12, true) * d.getUint16(12, true));
  const tx = dv.getInt16(6, true), tz = dv.getInt16(8, true), cell = dv.getUint16(10, true), n = dv.getUint16(12, true), halo = dv.getUint16(14, true);
  return {
    version, tx, tz, cell, n, halo,
    x0: tx * TERRAIN_TILE_SIZE - halo * cell,
    z0: tz * TERRAIN_TILE_SIZE - halo * cell,
    heights, cover,
  };
}

/**
 * 저해상도 전역 지형 개요 인코더 (terrain_overview.bin, cell=80m 또는 100m)
 * Header (20B LE): u32 magic('HDEO'), u16 version(1), u16 cell, f32 x0, f32 z0, u16 nx, u16 nz
 * Payload: Int16Array(nx*nz) heights(0.1m) + Uint8Array(nx*nz) cover(0..7)
 */
export function encodeTerrainOverview({ cell, x0, z0, nx, nz, heights, cover }) {
  const len = nx * nz;
  if (!heights || heights.length < len) throw new Error(`encodeTerrainOverview: heights length ${heights?.length} < ${len}`);
  if (!cover || cover.length < len) throw new Error(`encodeTerrainOverview: cover length ${cover?.length} < ${len}`);

  const buf = new ArrayBuffer(20 + len * 3);
  const dv = new DataView(buf);
  dv.setUint32(0, DEM_OVERVIEW_MAGIC, true);
  dv.setUint16(4, CHUNK_VERSION, true);
  dv.setUint16(6, cell, true);
  dv.setFloat32(8, x0, true);
  dv.setFloat32(12, z0, true);
  dv.setUint16(16, nx, true);
  dv.setUint16(18, nz, true);

  let o = 20;
  for (let i = 0; i < len; i++, o += 2) {
    dv.setInt16(o, clampI16(heights[i] * QUANT), true);
  }
  const u8 = new Uint8Array(buf, 20 + len * 2, len);
  for (let i = 0; i < len; i++) u8[i] = cover[i] & 255;
  return buf;
}

export function decodeTerrainOverview(buf) {
  const [dv, version, heights, cover] = demBody(buf, 20, DEM_OVERVIEW_MAGIC, 'overview', ' overview', d => d.getUint16(16, true) * d.getUint16(18, true));
  return { version, cell: dv.getUint16(6, true), x0: dv.getFloat32(8, true), z0: dv.getFloat32(12, true), nx: dv.getUint16(16, true), nz: dv.getUint16(18, true), heights, cover };
}
