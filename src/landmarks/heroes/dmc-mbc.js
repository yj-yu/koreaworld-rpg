// [A20] 상암 DMC 누리꿈스퀘어 · MBC 신사옥 (마포구 상암동 · 쌍둥이 디지털미디어 방송타워 + 스카이브리지 + 경사 유리 아트리움 + 옥상 송신탑 · 4버킷 공유)
import { DMC_MBC_SPEC, localFrame } from '../index.js';

export function buildDmcMbc(A) {
  const o = DMC_MBC_SPEC, SK = o.skirt;
  const { V, box, stairs } = localFrame(A, o.ry);

  // 1) 화강석 포디움 기단 (HDEM 경사 -2.87m 대응 -4.2m 스커트) + 상암문화광장 진입 계단
  box('stone', -17, SK, -5, 82, 0.9 - SK, 44, 0xd4cec2, 4, 4);
  box('stone', 35, SK, 3, 38, 0.9 - SK, 60, 0xd4cec2, 4, 4);
  box('stone', -17, 0.72, 17.2, 82, 0.24, 0.6, 0xe4dfd5);
  box('stone', 35, 0.72, 33.2, 38, 0.24, 0.6, 0xe4dfd5);
  stairs(-16, 14, 17.2, 1, 0.9, -0.8, 0.45, 0xd8d2c6);

  // 2) 중앙 경사 유리 아트리움 로비 (3단 스텝백 디지털 글라스 홀 + 경사 지붕 강철 리브 + 캐노피)
  for (const [z, d, y0, y1] of [[2, 24, 0.9, 10], [-2, 20, 10, 18], [-6, 14, 18, 25]]) {
    box('glass', -1, y0, z, 35, y1 - y0, d, 0x9ec4de, 3.0, 3.8);
    box('metal', -1, y1 - 0.35, z, 35.8, 0.45, d + 0.6, 0xcad4de);
  }
  for (let x = -15; x <= 13; x += 7) {
    A.beam('metal', ...V(x, 10.2, 14.1), ...V(x, 25.1, 1.1), 0.22, 0xd6dfe8);
  }
  box('metal', -1, 5.8, 16.5, 28, 0.45, 6.2, 0xb8c4d0);
  box('glow', -1, 5.45, 16.8, 25, 0.22, 0.5, 0xffe2a8);

  // 3) 쌍둥이 디지털미디어 방송타워 (서측 방송센터 65m · 동측 경영/미디어센터 71m)
  for (const [cx, cz, w, d, h1, h2, uw, ud, ph] of o.towers) {
    box('glass', cx, 0.9, cz, w, h1 - 0.9, d, 0x82aac6, 3.2, 4.0);
    box('glass', cx, h1, cz, uw, h2 - h1, ud, 0x96bed8, 3.2, 4.0);
    box('metal', cx, h2, cz, uw - 4, ph, ud - 4, 0x808e9c);
    // 모서리 메탈 프레임 피어 + 12m 간격 수평 루버 띠
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box('metal', cx + sx * (w * 0.5 - 0.4), 0.9, cz + sz * (d * 0.5 - 0.4), 1.3, h1 - 0.9, 1.3, 0xc6d0da);
    }
    for (let y = 13; y < h1 - 2; y += 12) box('metal', cx, y, cz, w + 0.7, 0.55, d + 0.7, 0xcfd9e3);
    box('metal', cx, h2 - 0.5, cz, uw + 0.9, 0.7, ud + 0.9, 0xd8e1ea);
    // 야간 미디어 파사드 LED 크라운 띠 + 광장 정면 수직 시안 액센트
    box('glow', cx, h2 - 0.85, cz, uw + 1.1, 0.42, ud + 1.1, 0x72ecff);
    box('glow', cx, h1 - 0.6, cz, w + 0.9, 0.36, d + 0.9, 0xeaf8ff);
    for (const sx of [-0.36, 0.36]) for (const sz of [-1, 1]) box('glow', cx + sx * w, 12, cz + sz * (d * 0.5 + 0.3), 0.42, h1 - 14, 0.28, 0x4ae6ff);
  }

  // 4) 상부 구조 스카이브리지 (y=38..48m, 쌍둥이 타워 연결 + 워렌 트러스 사재 + 시안/백색 LED)
  box('glass', -1, 39.0, 0, 38, 8.4, 12.6, 0xa8d0e8, 2.8, 3.8);
  box('metal', -1, 38.0, 0, 39, 1.05, 13.4, 0xd2dce6);
  box('metal', -1, 47.4, 0, 39, 1.05, 13.4, 0xd2dce6);
  for (const sz of [-6.6, 6.6]) {
    for (let i = 0; i < 6; i++) {
      const x0 = -19 + i * 6, xm = x0 + 3, x1 = x0 + 6;
      A.beam('metal', ...V(x0, 38.6, sz), ...V(xm, 47.6, sz), 0.24, 0xc8d3de);
      A.beam('metal', ...V(xm, 47.6, sz), ...V(x1, 38.6, sz), 0.24, 0xc8d3de);
    }
    const gz = sz > 0 ? 6.85 : -6.85;
    box('glow', -1, 37.85, gz, 38.6, 0.42, 0.32, 0x5ceeff);
    box('glow', -1, 48.2, gz, 38.6, 0.36, 0.32, 0xf0fbff);
  }
  box('glow', -1, 25.1, 1.3, 35.4, 0.34, 0.32, 0x8ef2ff);

  // 5) 옥상 방송 송신탑 마스트 + 위성 업링크 파라볼라 접시 + 항공 장애등
  const [mx, , mz] = V(34, 0, 2);
  A.frustum('metal', mx, 71, mz, 1.6, 1.6, 0.25, 0.25, 8.5, 6, 0, 0xd0dae4);
  for (const hy of [74, 77]) box('metal', 34, hy, 2, 4.6, 0.26, 0.45, 0xdce4ec);
  A.box('glow', mx, 79.4, mz, 0.65, 0.65, 0.65, 0, 0xff3b30);
  const [dx, , dz] = V(-38, 0, -4);
  A.frustum('metal', dx, 65, dz, 0.55, 0.55, 0.4, 0.4, 2.2, 6, 0, 0xa8b4c0);
  A.frustum('metal', dx, 67.0, dz, 0.6, 0.6, 3.2, 2.6, 1.6, 10, o.ry, 0xe2e8ee);
  A.frustum('metal', dx + 5, 65, dz, 0.35, 0.35, 0.12, 0.12, 6.5, 4, 0, 0xcad4de);
}
