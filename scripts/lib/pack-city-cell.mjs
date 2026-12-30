// Keep a cell recovered from the pinned map byte-identical to the web build.
// 'SEO3': 머리 20바이트 뒤에 항목 머리 6바이트를 바이트 자리별 면 6개(각 n바이트)로 모으고(같은 성격의 바이트끼리 붙어 gzip이 잘 줄인다),
//   꼭짓점은 SEO2처럼 앞 점과의 차이를 지그재그 가변 길이 정수로, 항목 첫 점만 앞 항목 첫 점과의 차이(청크 안 항목은 공간적으로 가까움).
//   gzip 기준 SEO2보다 약 7% 작다. 근거: 열 단위 전치(Blosc shuffle), 공간 정렬 좌표의 차분 부호화. src/chunk-decode.js decodeChunk가 읽는다
export function packCityCell(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.length), head = [...buf.subarray(0, 20)], P = [];
  head[3] = 0x33;
  let o = 20;
  const n = dv.getUint16(10, true) + dv.getUint16(12, true), H = Buffer.alloc(6 * n);
  const zz = d => { let z = d < 0 ? -2 * d - 1 : 2 * d; while (z >= 128) { P.push(z & 127 | 128); z = Math.floor(z / 128); } P.push(z); };
  let fx = 0, fz = 0;
  for (let k = 0; k < n; k++) {
    for (let q = 0; q < 6; q++) H[q * n + k] = buf[o + q];
    const m = dv.getUint16(o + 4, true); o += 6;
    let px = 0, pz = 0;
    for (let j = 0; j < m; j++) {
      const x = dv.getInt16(o, true), z = dv.getInt16(o + 2, true); o += 4;
      if (j) { zz(x - px); zz(z - pz); } else { zz(x - fx); zz(z - fz); fx = x; fz = z; }
      px = x; pz = z;
    }
  }
  if (o !== buf.length) throw new Error('unexpected tail');
  return Buffer.concat([Buffer.from(head), H, Buffer.from(P)]);
}
