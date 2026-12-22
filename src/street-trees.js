// 서울시 가로수 위치정보 2026 50 m 칸 수종 격자 (public/data/seoul-street-trees.bin, scripts/build-seoul-street-trees.mjs)
// at(x, z): 0 가로수 없음, 1 은행나무, 2 활엽수, 3 침엽수, 4 양버즘나무, 5 벚나무(4, 5는 v2 격자만). 칸이 비면 주변 8칸 중 가장 흔한 군(좌표 오차 50 m 흡수).
// v1은 칸마다 2비트, v2는 4비트. species: 활엽수에서 양버즘과 벚을 갈라 놓은 격자인지
export function parseStreetTrees(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x47545353) return null; // 'SSTG'
  const ver = dv.getUint16(4, true);
  if (ver > 2) { globalThis.dispatchEvent?.(new Event('koop:skew')); return null; } // written by a newer build than this page
  const v2 = ver > 1, per = v2 ? 2 : 4, bits = 8 / per, mask = (1 << bits) - 1;
  const cs = dv.getUint16(6, true), x0 = dv.getInt32(8, true), z0 = dv.getInt32(12, true), W = dv.getUint16(16, true), H = dv.getUint16(18, true);
  const g = new Uint8Array(buf, 20);
  const cell = (i, j) => (i < 0 || j < 0 || i >= W || j >= H) ? 0 : (g[Math.floor((j * W + i) / per)] >> ((j * W + i) % per * bits)) & mask;
  return {
    species: v2,
    at(x, z) {
      const i = Math.floor((x - x0) / cs), j = Math.floor((z - z0) / cs), c = cell(i, j);
      if (c) return c;
      const n = [0, 0, 0, 0, 0, 0];
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) n[cell(i + di, j + dj)]++;
      let best = 0;
      for (let c = 1; c < 6; c++) if (n[c] > (best && n[best])) best = c;
      return best;
    },
  };
}
let cache = null;
export const loadStreetTrees = url => cache ||= fetch(url).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && parseStreetTrees(b)).catch(() => null);
