// 서울 실제 대중교통 시설 점 (Overture Maps base/infrastructure, ODbL) — STPT v1 파서 + 공유 지연 로더
// 빌더: scripts/build-seoul-transit-points.mjs. kind 0 버스정류장, 1 따릉이 대여소, 2 지하철역, 3 철도역
export const TRANSIT_KIND = { BUS: 0, BIKE: 1, SUBWAY: 2, RAIL: 3 };

export function parseTransitPoints(buf) {
  if (!buf || buf.byteLength < 16) return null;
  const ab = buf instanceof ArrayBuffer ? buf : buf.buffer, off = buf instanceof ArrayBuffer ? 0 : buf.byteOffset;
  const dv = new DataView(ab, off, buf.byteLength);
  if (dv.getUint32(0, true) !== 0x54505453 || dv.getUint16(4, true) !== 1) return null; // 'STPT'
  const step = dv.getUint16(6, true) / 1000, count = dv.getUint32(8, true), nb = dv.getUint32(12, true);
  const pad = count & 1, oZ = 16 + count * 2, oK = oZ + count * 2, oN = oK + count + pad, oS = oN + count * 2;
  if (!count || buf.byteLength < oS + nb) return null;
  const xs = new Float32Array(count), zs = new Float32Array(count), kinds = new Uint8Array(count), nameIdx = new Uint16Array(count);
  for (let i = 0; i < count; i++) {
    xs[i] = dv.getInt16(16 + i * 2, true) * step;
    zs[i] = dv.getInt16(oZ + i * 2, true) * step;
    kinds[i] = dv.getUint8(oK + i);
    nameIdx[i] = dv.getUint16(oN + i * 2, true);
  }
  const names = new TextDecoder().decode(new Uint8Array(ab, off + oS, nb)).split('\n');
  return { count, xs, zs, kinds, nameIdx, names, nameOf: i => names[nameIdx[i]] || '' };
}

const _cache = new Map();
export function loadTransitPoints(url) {
  let p = _cache.get(url);
  if (!p) _cache.set(url, p = fetch(url).then(r => (r.ok ? r.arrayBuffer() : null)).then(parseTransitPoints).catch(() => null));
  return p;
}
