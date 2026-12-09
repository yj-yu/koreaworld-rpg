// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — namsan-tower (src/landmarks/index.js에서 무변경 이전)

export function buildNamsanTower(A) {
  // 남산 팔각광장 다단 기단 (-8m 급경사 스커트) + 전망 테라스
  A.frustum('stone', 0, -8, 0, 30, 30, 27, 27, 11, 8, 0, 0xc4beb2, 0, 0, true, false);
  A.frustum('glass', 0, 3, 0, 22, 22, 20.5, 20.5, 11.5, 8, 0, 0x88a4c0, 3.0, 3.8);
  A.box('stone', 0, 14.5, 0, 37, 1.8, 37, 0, 0xd8d2c6);
  A.box('glow', 0, 14.2, 0, 37.4, 0.45, 37.4, 0, 0xffe0a3);
  // 팔각정 (광장 서남측 — 화강석 기단 + 8주홍 기둥 + 곡선 팔각 기와지붕)
  A.frustum('stone', -24, 1.5, 18, 9.4, 9.4, 9.0, 9.0, 1.8, 8, 0, 0xd4cec2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    A.frustum('heritage', -24 + Math.cos(a) * 7.2, 3.3, 18 + Math.sin(a) * 7.2, 0.42, 0.42, 0.38, 0.38, 4.4, 6, 0, 0x9b2c20, 0, 0, false, false);
  }
  A.koreanRoof(-24, 7.6, 18, 19, 19, 4.8, 0, 0x363b42, 0x265844, 0x525a64);

  // 세장형 콘크리트 타워 샤프트 (16~138m) + 8개 수직 건축 리브 & 야간 LED 스파인
  A.frustum('stone', 0, 16, 0, 6.8, 6.8, 5.2, 5.2, 122, 16, 0, 0xeae7e0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    A.beam('metal', ca * 6.9, 16, sa * 6.9, ca * 5.3, 138, sa * 5.3, 0.28, 0xd2d8e0);
    if (i % 2 === 0) {
      A.beam('glow', ca * 7.1, 24, sa * 7.1, ca * 5.5, 135, sa * 5.5, 0.18, 0x38bdf8);
    }
  }

  // 다단 캔틸레버 전망대 포드 (136~175m) — 16개 방사형 강철 캔틸레버 핀 + T1~T5 유리층 + 회전 레스토랑
  A.frustum('metal', 0, 136, 0, 5.5, 5.5, 19.2, 19.2, 8.2, 16, 0, 0xc2ccd6, 0, 0, false, false);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    A.beam('metal', ca * 5.4, 136, sa * 5.4, ca * 19.4, 144.2, sa * 19.4, 0.34, 0x9aa6b4);
    A.beam('metal', ca * 19.7, 144.2, sa * 19.7, ca * 19.2, 164.2, sa * 19.2, 0.24, 0xb8c4d0);
  }
  A.frustum('glass', 0, 144.2, 0, 19.3, 19.3, 19.8, 19.8, 8.8, 16, 0, 0x5c8ab8, 2.4, 3.4);
  A.frustum('metal', 0, 152.8, 0, 20.2, 20.2, 20.2, 20.2, 0.8, 16, 0, 0xd4dce4, 0, 0, false, false);
  A.frustum('glow', 0, 153.6, 0, 20.3, 20.3, 20.3, 20.3, 1.8, 16, 0, 0x38bdf8);
  A.frustum('glass', 0, 155.4, 0, 19.7, 19.7, 18.6, 18.6, 8.6, 16, 0, 0x6e9cc8, 2.4, 3.4);
  A.frustum('stone', 0, 164.0, 0, 18.8, 18.8, 13.8, 13.8, 4.4, 16, 0, 0xe8e4dc);
  // 상부 회전 레스토랑 링 + 에메랄드 LED 크라운
  A.frustum('glass', 0, 168.4, 0, 13.8, 13.8, 12.6, 12.6, 5.6, 16, 0, 0x86b2da, 2.2, 3.0);
  A.frustum('glow', 0, 174.0, 0, 13.0, 13.0, 13.0, 13.0, 0.9, 16, 0, 0x34d399);

  // 4각 개방형 강철 격자 송신 철탑 마스트 (174~237m) — X자 브레이싱 + 방송 안테나 링 + 야간 발광축
  const mastTiers = 5;
  const mastY0 = 174.8, mastH = 42;
  const mRad = t => 3.5 * (1 - t * 0.66);
  for (let i = 0; i < mastTiers; i++) {
    const t0 = i / mastTiers, t1 = (i + 1) / mastTiers;
    const y0 = mastY0 + mastH * t0, y1 = mastY0 + mastH * t1;
    const r0 = mRad(t0), r1 = mRad(t1);
    // Approximate the photographed red/white bands using the existing lattice tiers.
    const legColor = i % 2 === 0 ? 0xb62930 : 0xdce4ec;
    const braceColor = i % 2 === 0 ? 0x9c2329 : 0xb8c6d4;
    for (let c = 0; c < 4; c++) {
      const a0 = (c / 4) * Math.PI * 2 + Math.PI / 4;
      const a1 = ((c + 1) / 4) * Math.PI * 2 + Math.PI / 4;
      const x0a = Math.cos(a0) * r0, z0a = Math.sin(a0) * r0;
      const x1a = Math.cos(a0) * r1, z1a = Math.sin(a0) * r1;
      const x0b = Math.cos(a1) * r0, z0b = Math.sin(a1) * r0;
      const x1b = Math.cos(a1) * r1, z1b = Math.sin(a1) * r1;
      A.beam('metal', x0a, y0, z0a, x1a, y1, z1a, 0.28, legColor);
      A.beam('metal', x0a, y0, z0a, x1b, y1, z1b, 0.14, braceColor);
      A.beam('metal', x0b, y0, z0b, x1a, y1, z1a, 0.14, braceColor);
    }
    if (i === 1 || i === 3) {
      A.frustum('metal', 0, y1 - 0.5, 0, r1 + 1.8, r1 + 1.8, r1 + 1.6, r1 + 1.6, 1.0, 8, 0, 0xc8d2dc);
      A.frustum('glow', 0, y1 + 0.5, 0, r1 + 1.85, r1 + 1.85, r1 + 1.85, r1 + 1.85, 0.55, 8, 0, 0x38bdf8);
    }
  }
  A.frustum('glow', 0, 175, 0, 0.65, 0.65, 0.28, 0.28, 56, 6, 0, 0x7dd3fc);
  A.frustum('metal', 0, 216.8, 0, 1.1, 1.1, 0.22, 0.22, 18.8, 8, 0, 0xe8eef4);
  A.box('glow', 0, 235.5, 0, 1.2, 2.4, 1.2, 0, 0xff3b30);
}
