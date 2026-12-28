// FMB2를 FMB1로 푼다 (번들 밖, src/fleet/models.js getAb가 부른다). FMB2는 빌드 때 scripts/meshopt-lite-glbs.mjs가 만든다:
// FMB1의 헤더와 JSON은 그대로 두고(JSON에 mo, sz 추가), 지오메트리마다 위치, uv, 인덱스, 법선, 색 줄을 meshoptimizer 코덱으로 부호화했다.
// 위치(Int16 x3)는 8바이트, 법선(Int8 x3)과 색(Uint8 x3)은 4바이트 간격으로 넓혀 부호화했으므로 풀 때 다시 좁힌다.

// The game passes the same decoder it uses for buildings. Standalone
// pack verification and earlier clients still call unpack(buffer).
export async function unpack(ab, M) {
  M ??= (await import('./meshopt_decoder.js')).MeshoptDecoder;
  await M.ready;
  const dv = new DataView(ab), jl = dv.getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 8, jl)));
  const out = new Uint8Array(8 + jl + J.sz), src = new Uint8Array(ab);
  out.set(src.subarray(0, 8 + jl)); out.set([0x46, 0x4d, 0x42, 0x31]);
  // Only widened rows need a second buffer. They are at most eight
  // bytes per vertex, even when a mesh has many more indices.
  const scratch = new Uint8Array(J.geos.reduce((max, [v]) => Math.max(max, v), 0) * 8);
  let s = 8 + jl;
  const decodeMesh = ([v, n, fl, off], g) => {
    let o = 8 + jl + off;
    const L = J.mo[g];
    const dec = (len, cnt, st, mode, w) => {
      const t = w === st ? out.subarray(o, o + cnt * st) : scratch.subarray(0, cnt * st);
      M.decodeGltfBuffer(t, cnt, st, src.subarray(s, s + len), mode); s += len;
      // Narrow each widened row by copying bytes. A subarray view per vertex made hundreds of thousands of throwaway objects
      // while the traffic pack (9 MB) was unpacked, one burst of garbage mid-game.
      if (w !== st) for (let i = 0, a = o, b = 0; i < cnt; i++, b += st) for (let k = 0; k < w; k++) out[a++] = t[b + k];
      o += cnt * w;
    };
    dec(L[0], v, 8, 'ATTRIBUTES', 6);
    if (fl & 2) dec(L[1], v, 4, 'ATTRIBUTES', 4);
    if (L[2] < 0) { out.set(src.subarray(s, s - L[2]), o); s -= L[2]; o -= L[2]; } else dec(L[2], n, 2, 'TRIANGLES', 2);
    dec(L[3], v, 4, 'ATTRIBUTES', 3);
    if (fl & 1) dec(L[4], v, 4, 'ATTRIBUTES', 3);
  };
  try { J.geos.forEach(decodeMesh); } finally { scratch.buffer.transfer?.(0); }
  return out.buffer;
}
