// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, daehanmun (src/landmarks/index.js에서 무변경 이전)
import { DAEHANMUN_SPEC, localFrame } from '../index.js';
import { gridGround } from '../shapes.js';

export function buildDaehanmun(A) {
  const o = DAEHANMUN_SPEC, { V, box, stairs } = localFrame(A, o.ry), ground = gridGround(o.gx, o.gz, o.gH);
  const D = o.D, hw = o.baseW / 2, hd = o.baseD / 2, cTop = D + o.colH;
  // 1) 장대석 기단 (지반 최저 −1m 스커트) + 갑석 + 앞,뒤 계단(중앙 3칸 폭)
  const gMin = Math.min(...o.gH.flat()) - 1;
  box('stone', 0, gMin, 0, o.baseW, D - gMin, o.baseD, 0xc6bfb1);
  box('stone', 0, D - 0.18, 0, o.baseW + 0.25, 0.2, o.baseD + 0.25, 0xd8d1c4);
  for (const dir of [1, -1]) stairs(-6.0, 6.0, dir * (hd + 0.12), dir, D, ground(0, dir * (hd + 1.2)), 0.34, 0xc9c2b4);
  // 2) 주초 + 주홍 원기둥 12본 (3칸 × 2칸)
  for (const lx of o.colX) for (const lz of o.colZ) {
    box('stone', lx, D, lz, 0.85, 0.32, 0.85, 0xcfc8bb);
    const [x, , z] = V(lx, 0, lz);
    A.frustum('heritage', x, D + 0.3, z, o.colR, o.colR, o.colR * 0.9, o.colR * 0.9, o.colH - 0.3, 10, 0, 0xa12e22, 0, 0, false, false);
  }
  // 3) 중앙열 판문 3쌍(낮 개방: 안쪽으로 90° 젖힘) + 문 위 인방,홍살 + 앞,뒤 창방 단청
  for (let k = 0; k < 3; k++) {
    const x0 = o.colX[k] + o.colR, x1 = o.colX[k + 1] - o.colR, w = (x1 - x0) / 2;
    for (const [ex, s] of [[x0, 1], [x1, -1]]) box('heritage', ex + s * 0.07, D + 0.05, -w / 2, 0.12, 3.3, w, 0x7e2219);
    box('heritage', (x0 + x1) / 2, D + 3.35, 0, x1 - x0, 0.28, 0.32, 0x6e2a1e);
    for (let x = x0 + 0.15; x < x1 - 0.1; x += 0.3) box('heritage', x, D + 3.63, 0, 0.06, cTop - D - 3.85, 0.06, 0x9b2a20);
  }
  for (const lz of o.colZ) box('heritage', 0, cTop - 0.45, lz, o.colX[3] * 2 + 0.8, 0.45, 0.42, lz ? 0x2f6b55 : 0x8f2d22);
  // 4) 정면 현판 (옅은 바탕과 적갈색 테, 문자 미표현) + 지붕(A01 koreanRoof 공유)
  box('heritage', 0, cTop - 0.15, o.colZ[2] + 0.45, 2.7, 1.25, 0.16, 0x78483f);
  box('accent', 0, cTop - 0.02, o.colZ[2] + 0.55, 2.3, 1.0, 0.1, 0xcac1ad);
  A.koreanRoof(...V(0, cTop + 0.95, 0), o.roof.w, o.roof.d, o.roof.h, o.ry, 0x343a41, 0x255a45, 0x4f5761);
  // 5) 야간: 처마 밑 앞,뒤 조명 띠 + 기단 모서리 투광등 4기
  // 전면 조명 띠는 보행자 시점에서 현판을 가리지 않도록 현판 뒤에 둔다.
  for (const z of [-(hd - 0.2), o.colZ[2] + 0.25])
    box('glow', 0, cTop - 0.25, z, o.baseW - 1.0, 0.18, 0.18, 0xffd28a);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box('glow', sx * (hw - 0.5), D + 0.02, sz * (hd - 0.5), 0.35, 0.2, 0.35, 0xffe2b0);
}
