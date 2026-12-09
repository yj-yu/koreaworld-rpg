// [A21] 도곡 타워팰리스 3차 G동 (강남구 도곡동 · 69층 264m · 3날개 Y형 트레포일 초고층 주거타워 + 테이퍼 계단식 크라운 + 수직 메탈 챔퍼 핀 + 야간 크라운 조명 · 4버킷 공유)
import { TOWER_PALACE_SPEC, localFrame } from '../index.js';

export function buildTowerPalace(A) {
  const o = TOWER_PALACE_SPEC, SK = o.skirt;
  const PI2 = Math.PI * 2;

  // 1) 화강석 포디움 광장 기단 (양재천 방향 HDEM -3.39m 경사 대응 -5.0m 스커트) + 중앙 코어
  A.frustum('stone', 0, SK, 0, 40.2, 40.2, 40.2, 40.2, 1.0 - SK, 12, o.a0, 0xd4cdc0);
  A.frustum('stone', 0, 0.9, 0, 25.5, 25.5, 24.5, 24.5, 5.6, 12, o.a0, 0xdfd8cc);
  A.frustum('glass', 0, 6.2, 0, 16.4, 16.4, 15.2, 15.2, 228, 6, -o.a0, 0x8ea8c0, 3.0, 3.5);
  A.frustum('glass', 0, 234.2, 0, 13.8, 13.8, 11.4, 11.4, 21.8, 6, -o.a0, 0xa0bbd4, 3.0, 3.5);

  // 2) 3날개 트레포일(Y형 120° 대칭 · OSM c_13_17 #35 방위 정합) 본체 + 계단식 테라스 세트백 + 수직 메탈 핀
  for (let k = 0; k < 3; k++) {
    const ang = o.a0 + (k * PI2) / 3;
    const { box } = localFrame(A, -ang);
    // 저층 화강석 로비 포디움 & 진입 캐노피 조명
    box('stone', 18.5, SK, 0, 37.5, 8.2 - SK, 17.6, 0xdad3c6, 4, 4);
    box('glass', 20.5, 1.2, 0, 34.5, 6.8, 15.4, 0x8ca9c2, 3.0, 3.4);
    box('glow', 37.3, 4.8, 0, 0.35, 0.28, 11.2, 0xffe0a4);

    // 4단 테이퍼 계단식 주거 타워 날개 + 외측 챔퍼 노즈 베이
    for (const [y0, y1, len, w, col] of o.tiers) {
      const h = y1 - y0, cx = len * 0.5;
      box('glass', cx, y0, 0, len, h, w, col, 3.0, 3.5);
      box('glass', len * 0.5 + 0.9, y0, 0, len + 1.6, h, w * 0.64, col + 0x0a0a0a, 3.0, 3.5);
      // 수직 메탈 챔퍼 핀 (날개 좌우 어깨 + 선단 모서리)
      for (const sz of [-1, 1]) {
        box('metal', len - 0.3, y0, sz * w * 0.33, 0.95, h, 0.95, 0xcbc3b7);
        box('metal', len * 0.62, y0, sz * (w * 0.5 + 0.2), 1.1, h, 0.85, 0xc2bab0);
      }
      // 세트백 테라스 코핑 + 야간 샴페인 골드 업라이팅
      box('metal', cx, y1 - 0.55, 0, len + 2.2, 0.75, w + 0.7, 0xb8c0c8);
      if (y1 >= 166) box('glow', cx + 0.5, y1 + 0.12, 0, len + 1.6, 0.45, w + 0.4, 0xffe2a2);
    }
    // 피난층·설비층 수평 루버 밴드
    for (const fy of [62, 118]) box('metal', 18.5, fy, 0, 38.2, 1.1, 16.8, 0x808c98);
    // 최상부 크라운 수직 조명 핀
    box('glow', 17.8, 234, 0, 0.55, 21.5, 0.55, 0xffd888);
  }

  // 3) 최상부 스텝 크라운 랜턴 + 개방형 메탈 프레임 + 항공 장애등 (264m)
  A.ringShell('metal', 0, 255.8, 0, 9.8, 12.2, 9.2, 11.4, 1.2, 6, 1, -o.a0, 0xd4cec4);
  A.ringShell('glow', 0, 253.8, 0, 11.0, 12.3, 10.4, 11.7, 2.2, 6, 1, -o.a0, 0xffe8ae);
  A.ringShell('metal', 0, 258.8, 0, 7.6, 9.8, 7.2, 9.2, 0.95, 6, 1, -o.a0, 0xdcd6cc);
  for (let i = 0; i < 6; i++) {
    const a = o.a0 + (i * PI2) / 6;
    A.box('metal', Math.cos(a) * 10.2, 252, Math.sin(a) * 10.2, 0.9, 7.8, 0.9, -a, 0xd4cec4);
  }
  A.frustum('metal', 0, 256, 0, 0.75, 0.75, 0.18, 0.18, 7.8, 6, 0, 0xc8d0d8);
  A.box('glow', 0, 263.5, 0, 1.1, 1.1, 1.1, 0, 0xff3b30);
}
