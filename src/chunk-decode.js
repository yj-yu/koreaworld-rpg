// Binary geometry and terrain decoders shared by the main thread and chunk worker.
export const CHUNK_SIZE = 500;
export const CHUNK_MAGIC = 0x554f4553; // 'SEOU'
export const CHUNK_VERSION = 1;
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
export const RFLAG_CONT0 = 8;
export const RFLAG_CONT1 = 16;
export const RFLAG_LAYER_SHIFT = 5;
export const RFLAG_LAYER_MASK = 0x60;
export const RFLAG_EXPLICIT = 128;

// [BLDG-C21b] 워커(src/chunk-worker.js)와 HLOD 후처리(scripts/recolor-hlod.mjs)가 함께 쓰는 건물 해시,절차적 유리 판정 — 정의는 여기 한 곳(5차 재리뷰 important 1: 후처리가 BFLAG_GLASS만 보고 이 판정을 빠뜨려 HLOD 2,040블록 외벽색 불일치)
export function rnd(a, b, s = 0) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663) ^ (s * 83492791), 2654435761);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// 유리 외벽: 데이터 플래그 또는 용도,높이,두 번째 해시 r2 = rnd(round(cz,5), round(cx,2))(cx*cz = 풋프린트 꼭짓점 평균). 궁궐 문,fill 예외는 호출 쪽
export const procGlass = (flags, k, h, r2) => !!(flags & BFLAG_GLASS) || (k === 3 && h >= 20 && r2 < 0.75) || (k !== 1 && k !== 2 && h >= 40 && r2 < 0.6) || (k === 7 && h >= 20 && r2 < 0.3);

export function unpackRoofIndex(flags) {
  return (flags & BFLAG_ROOF_MASK) >>> BFLAG_ROOF_SHIFT;
}

export function chunkOrigin(tx, tz) {
  return [tx * CHUNK_SIZE + CHUNK_SIZE * 0.5, tz * CHUNK_SIZE + CHUNK_SIZE * 0.5];
}

/**
 * 청크 디코더 (Web Worker 내 초고속 파싱)
 */
export function decodeChunk(buf) {
  const dv = new DataView(buf);
  let o = 4;
  const u16 = () => dv.getUint16((o += 2) - 2, true), i16 = () => dv.getInt16((o += 2) - 2, true), u8 = () => dv.getUint8(o++);
  if (dv.getUint32(0, true) !== CHUNK_MAGIC) throw new Error('chunk');
  const version = u16(), tx = i16(), tz = i16(), bCount = u16(), rCount = u16();
  o += 6;
  const [ox, oz] = chunkOrigin(tx, tz), invQ = 1 / QUANT;
  const rdPts = () => {
    const n = u16() * 2, pts = new Float32Array(n);
    for (let j = 0; j < n; j += 2) { pts[j] = ox + i16() * invQ; pts[j + 1] = oz + i16() * invQ; }
    return pts;
  };
  return {
    version, tx, tz,
    buildings: Array.from({ length: bCount }, () => ({ h: u16() * .1, k: u8(), flags: u8(), pts: rdPts() })),
    roads: Array.from({ length: rCount }, () => ({ c: u8(), flags: u8(), w: u16() * .1, pts: rdPts() })),
  };
}

export const TERRAIN_TILE_SIZE = 1000;
export const DEM_MAGIC = 0x4d454448;          // 'HDEM'
export const DEM_OVERVIEW_MAGIC = 0x4f454448; // 'HDEO'

function asDataView(buf) {
  return ArrayBuffer.isView(buf)
    ? new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
    : new DataView(buf);
}

// [BLDG-A9] DEM 타일,개요 공용: 같은 검사,같은 오류 문구(k: 'tile'/'overview', m: ''/' overview'), 헤더 H바이트 뒤 높이(Int16/QUANT),피복(복사본) — 워커 번들 절감, 값 동일
function demBody(buf, H, magic, lenOf) {
  const dv = asDataView(buf), u16 = o => dv.getUint16(o, true), i16 = o => dv.getInt16(o, true);
  const len = dv.byteLength >= H ? lenOf(u16) : -1;
  if (len < 0 || dv.getUint32(0, true) !== magic || u16(4) !== CHUNK_VERSION || dv.byteLength < H + len * 3) throw new Error('DEM');
  const heights = new Float32Array(len);
  for (let i = 0; i < len; i++) heights[i] = i16(H + i * 2) / QUANT;
  return [dv, heights, new Uint8Array(dv.buffer, dv.byteOffset + H + len * 2, len).slice(), u16, i16];
}
export function decodeTerrainTile(buf, fixWater) {
  const [, heights, cover, u16, i16] = demBody(buf, 16, DEM_MAGIC, u => u(12) ** 2);
  const tx = i16(6), tz = i16(8), cell = u16(10), n = u16(12), halo = u16(14);
  if (fixWater) for (let q = n, e = heights.length - n; q < e; q++) if (cover[q] == 3 && q % n && q % n < n - 1)
    for (const d of [1, n]) if (cover[q - d] != 3 && cover[q + d] != 3 && heights[q] > Math.max(heights[q - d], heights[q + d]) + .5) heights[q] = (heights[q - d] + heights[q + d]) * .5 - .7;
  return { version: CHUNK_VERSION, tx, tz, cell, n, halo, x0: tx * TERRAIN_TILE_SIZE - halo * cell, z0: tz * TERRAIN_TILE_SIZE - halo * cell, heights, cover };
}

export function decodeTerrainOverview(buf) {
  const [dv, heights, cover, u16] = demBody(buf, 20, DEM_OVERVIEW_MAGIC, u => u(16) * u(18));
  return { version: CHUNK_VERSION, cell: u16(6), x0: dv.getFloat32(8, true), z0: dv.getFloat32(12, true), nx: u16(16), nz: u16(18), heights, cover };
}
