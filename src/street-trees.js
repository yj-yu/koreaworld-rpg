// 서울시 가로수 위치정보 2026 50 m 칸 수종 격자 (public/data/seoul-street-trees.bin, scripts/build-seoul-street-trees.mjs)
// at(x, z): 0 가로수 없음, 1 은행나무, 2 활엽수, 3 침엽수. 칸이 비면 주변 8칸 중 가장 흔한 군(좌표 오차 50 m 흡수).
export function parseStreetTrees(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x47545353) return null; // 'SSTG'
  const cs = dv.getUint16(6, true), x0 = dv.getInt32(8, true), z0 = dv.getInt32(12, true), W = dv.getUint16(16, true), H = dv.getUint16(18, true);
  const g = new Uint8Array(buf, 20);
  const cell = (i, j) => (i < 0 || j < 0 || i >= W || j >= H) ? 0 : (g[(j * W + i) >> 2] >> (((j * W + i) & 3) * 2)) & 3;
  return {
    at(x, z) {
      const i = Math.floor((x - x0) / cs), j = Math.floor((z - z0) / cs), c = cell(i, j);
      if (c) return c;
      const n = [0, 0, 0, 0];
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) n[cell(i + di, j + dj)]++;
      return n[1] + n[2] + n[3] ? (n[1] >= n[2] && n[1] >= n[3] ? 1 : n[2] >= n[3] ? 2 : 3) : 0;
    },
  };
}
let cache = null;
export const loadStreetTrees = url => cache ||= fetch(url).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && parseStreetTrees(b)).catch(() => null);
