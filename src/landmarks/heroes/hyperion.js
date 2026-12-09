// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — hyperion (A07, 스펙,출처는 src/landmarks/index.js HYPERION_TOWERS)
import { HYPERION_TOWERS } from '../index.js';

export function buildHyperion(A) {
  for (const [cx, cz, w, d, h, dy, ry] of HYPERION_TOWERS) {
    const cs = Math.cos(ry), sn = Math.sin(ry), hs = h * 0.88, y1 = dy + hs;
    const at = (lx, lz) => [cx + lx * cs + lz * sn, cz - lx * sn + lz * cs];
    A.box('stone', cx, dy - 5, cz, w + 5, 23, d + 5, ry, 0xd8d2c6, 4, 4.5);                 // 저층 상가 포디움(지반 −5m 스커트)
    A.box('glass', cx, dy + 18, cz, w, hs - 18, d, ry, 0x8ea8bf, 3.2, 3.5);                 // 커튼월 본체
    A.box('glass', cx, y1, cz, w * 0.84, h * 0.06, d * 0.84, ry, 0x9db6cb, 3.2, 3.5);       // 세트백 상층
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const [px, pz] = at(sx * w / 2, sz * d / 2), [kx, kz] = at(sx * w * 0.4, sz * d * 0.4);
      A.box('stone', px, dy + 18, pz, 2.6, hs - 18, 2.6, ry, 0xe6dfd2);                     // 모서리 석재 피어
      A.box('metal', kx, y1, kz, 1.4, h * 0.12, 1.4, ry, 0xb7c0c9);                         // 크라운 격자 기둥
    }
    for (let y = dy + 18 + 34.5; y < y1 - 4; y += 35) A.box('stone', cx, y, cz, w + 0.6, 1.0, d + 0.6, ry, 0xe6dfd2); // 피난층 띠
    for (const [k, hy] of [[1, 0.94], [0.84, 0.99]]) A.box('metal', cx, dy + h * hy, cz, w * k * 0.84 + 1, 1.3, d * k * 0.84 + 1, ry, 0xb7c0c9);
    A.box('glow', cx, y1 - 0.6, cz, w + 0.4, 0.5, d + 0.4, ry, 0xdbeafe);                     // 야간 상층 띠 조명
    A.box('glow', cx, dy + h - 0.4, cz, w * 0.7, 0.4, d * 0.7, ry, 0xffffff);
    A.box('accent', cx, dy + h, cz, 0.6, 3, 0.6, 0, 0xd02a2a);                                // 항공 장애등 마스트
  }
}
