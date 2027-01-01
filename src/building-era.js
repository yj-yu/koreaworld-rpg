// 건축물 준공연도(사용승인일) 연대,구조 사이드카 public/data/bldg-era.bin 코덱 (Node 굽기 스크립트 / 브라우저 워커 공용)
// 굽기: scripts/bake-building-eras.mjs (원자료: 브이월드 GIS건물통합정보 AL_D010 SHP의 사용승인일자,건축물구조명, scripts/import-building-eras.mjs)
// 청크 파일(c_*.bin)은 그대로 두고, 청크마다 건물 순서(decodeChunk buildings 순서)대로 건물 1개당 1바이트를 따로 담는다.
//   바이트: 비트 0..2 연대(0 모름, ERA_BANDS 참고), 비트 3..5 구조(0 모름, STRUCT 참고), 비트 6,7 예약
// 청크를 다시 구워 건물 수가 바뀌면 그 청크 행은 쓰지 않는다(eraRows가 null, 예전 용도별 팔레트로 돌아감).
export const ERA_MAGIC = 0x31524542; // 'BER1'
export const ERA_VERSION = 1;
// 연대 경계(사용승인 연도). 1 = 1969 이전, 2 = 1970~1984, 3 = 1985~1996, 4 = 1997~2009, 5 = 2010 이후
//   1985 다세대주택 제도 도입, 1990 다가구 도입 뒤 적벽돌 다세대 붐(3), 1997 무렵부터 화강석,드라이비트 빌라(4),
//   2009 도시형생활주택 도입 뒤 백색,회색 석재,고벽돌 신축(5). 경계는 제도 시점에 맞춘 추정 구간이다.
export const ERA_BANDS = [1970, 1985, 1997, 2010];
// 구조: 1 조적(벽돌,블록), 2 철근콘크리트, 3 철골,철골철근콘크리트, 4 목구조, 5 기타
export const STRUCT = { masonry: 1, rc: 2, steel: 3, wood: 4, other: 5 };

export function eraOfYear(y) {
  if (!(y >= 1900 && y <= 2100)) return 0;
  let e = 1;
  for (const b of ERA_BANDS) if (y >= b) e++;
  return e;
}

// 건축물구조명/코드 → STRUCT. 건축물대장 구조코드: 1x 조적, 2x 콘크리트, 3x 강구조, 4x 철골철근콘크리트, 5x 목구조 (예: 11 벽돌구조, 21 철근콘크리트구조, 31 일반철골구조, 41 철골철근콘크리트구조, 51 일반목구조)
export function structOf(v) {
  const s = String(v ?? '').trim();
  if (!s) return 0;
  if (/철골철근|SRC/i.test(s)) return STRUCT.steel;
  if (/벽돌|조적|블록|블럭|석조|^1\d$/.test(s)) return STRUCT.masonry;
  if (/콘크리트|^2\d$/.test(s)) return STRUCT.rc;
  if (/철골|강구조|^[34]\d$/.test(s)) return STRUCT.steel;
  if (/목|^5\d$/.test(s)) return STRUCT.wood;
  return STRUCT.other;
}

export const packEra = (era, struct) => (era & 7) | (struct & 7) << 3;
export const unpackEra = c => [c & 7, c >> 3 & 7];

// rows: [{ tx, tz, codes: Uint8Array }] → ArrayBuffer
export function encodeEraTable(rows) {
  const H = 12, T = 8 * rows.length, body = rows.reduce((s, r) => s + r.codes.length, 0);
  const buf = new ArrayBuffer(H + T + body), dv = new DataView(buf), u8 = new Uint8Array(buf);
  dv.setUint32(0, ERA_MAGIC, true); dv.setUint16(4, ERA_VERSION, true); dv.setUint16(6, rows.length, true); dv.setUint32(8, body, true);
  let o = H + T;
  rows.forEach((r, i) => {
    const t = H + i * 8;
    dv.setInt16(t, r.tx, true); dv.setInt16(t + 2, r.tz, true); dv.setUint16(t + 4, r.codes.length, true); dv.setUint16(t + 6, 0, true);
    u8.set(r.codes, o); o += r.codes.length;
  });
  return buf;
}

// ArrayBuffer → Map('tx,tz' → Uint8Array 보기). 형식이 다르면 빈 Map
export function decodeEraTable(buf) {
  const M = new Map();
  if (!buf || buf.byteLength < 12) return M;
  const ab = ArrayBuffer.isView(buf) ? buf.buffer : buf, off = ArrayBuffer.isView(buf) ? buf.byteOffset : 0, bl = buf.byteLength;
  const dv = new DataView(ab, off, bl);
  if (dv.getUint32(0, true) !== ERA_MAGIC || dv.getUint16(4, true) !== ERA_VERSION) return M;
  const n = dv.getUint16(6, true), H = 12;
  let o = H + 8 * n;
  if (o + dv.getUint32(8, true) !== bl) return M;
  for (let i = 0; i < n; i++) {
    const t = H + i * 8, len = dv.getUint16(t + 4, true);
    if (o + len > bl) return new Map();
    M.set(dv.getInt16(t, true) + ',' + dv.getInt16(t + 2, true), new Uint8Array(ab, off + o, len));
    o += len;
  }
  return o === bl ? M : new Map();
}

// 청크 건물 수와 맞을 때만 그 청크의 바이트 배열
export const eraRows = (M, tx, tz, nB) => { const r = M && M.get(tx + ',' + tz); return r && r.length === nB ? r : null; };

// 워커가 쓰는 두 판정(eraPalette, eraNoCurtain)은 워커 공유 청크 src/chunk-decode.js에 있다
export { eraPalette, eraNoCurtain } from './chunk-decode.js';
