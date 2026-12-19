// 서울 실제 대중교통 시설 점 (Overture Maps base/infrastructure, ODbL), STPT v1 파서 + 공유 지연 로더
// 빌더: scripts/build-seoul-transit-points.mjs. kind 0 버스정류장, 1 따릉이 대여소, 2 지하철역, 3 철도역
export const TRANSIT_KIND = { BUS: 0, BIKE: 1, SUBWAY: 2, RAIL: 3 };

// STPT v2 (빌드가 dist에서 바꿈, scripts/pack-chunks-v2.mjs): x, z, 이름 번호를 앞 점과의 차이(int16 감김, zigzag)로, 아래 바이트 줄과 위 바이트 줄로 나눠 둔다. v1 배치로 되돌린다
const stpt1 = (ab, o0 = 0, len = ab.byteLength) => {
  const s = new Uint8Array(ab, o0, len), t = s.slice(), n = new DataView(t.buffer).getUint32(8, true), oN = 16 + n * 5 + (n & 1);
  if (!n || len < oN + n * 2) return null;
  t[4] = 1; t[5] = 0;
  for (const o of [16, 16 + n * 2, oN]) for (let i = 0, p = 0; i < n; i++) { const z = s[o + i] | s[o + n + i] << 8; p = (p + (z & 1 ? -(z + 1) / 2 : z / 2)) & 65535; t[o + i * 2] = p & 255; t[o + i * 2 + 1] = p >> 8; }
  return t.buffer;
};
export function parseTransitPoints(buf) {
  if (!buf || buf.byteLength < 16) return null;
  if (new Uint8Array(buf.buffer || buf, buf.byteOffset || 0, 6)[4] === 2) { buf = stpt1(buf.buffer || buf, buf.byteOffset || 0, buf.byteLength); if (!buf) return null; }
  const ab = buf instanceof ArrayBuffer ? buf : buf.buffer, off = buf instanceof ArrayBuffer ? 0 : buf.byteOffset;
  const dv = new DataView(ab, off, buf.byteLength);
  if (dv.getUint32(0, true) !== 0x54505453 || dv.getUint16(4, true) !== 1) return null; // 'STPT'
  const step = dv.getUint16(6, true) / 1000, count = dv.getUint32(8, true), nb = dv.getUint32(12, true);
  const pad = count & 1, oZ = 16 + count * 2, oK = oZ + count * 2, oN = oK + count + pad, oS = oN + count * 2;
  if (!count || step <= 0 || buf.byteLength < oS + nb) return null;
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
  const key = String(url);
  if (!_cache.has(key)) {
    const request = fetch(url).then(r => r.ok ? r.arrayBuffer() : null)
      .then(parseTransitPoints).catch(() => null);
    _cache.set(key, request);
    // Allow the other consumer to retry after a temporary network failure.
    request.then(points => { if (!points) _cache.delete(key); });
  }
  return _cache.get(key);
}
