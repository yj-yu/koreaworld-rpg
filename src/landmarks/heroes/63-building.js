// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, 63-building (src/landmarks/index.js에서 무변경 이전)

export function build63Building(A) {
  const ry = -0.38;
  // 화강석 기단 & 로비
  A.box('stone', 0, -6, 0, 56, 8, 34, ry, 0xd4cec2);
  A.box('glass', 0, 2, 0, 50, 12, 28, ry, 0xe0983e, 3.2, 4.0);
  // 63빌딩 황금 반사 테이퍼 I-슬래브 (14~249m), 유리 맵,하늘 반사와 곱해져도 연두빛이 아닌 금색으로 보이게 붉은 기를 높인 색
  const tiers = 7;
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers, t1 = (i + 1) / tiers;
    const y0 = 14 + 224 * t0, y1 = 14 + 224 * t1;
    const w0 = 50 - 16 * t0, w1 = 50 - 16 * t1;
    const d0 = 26 - 9 * t0, d1 = 26 - 9 * t1;
    // frustum(segs=4)는 이미 내부적으로 +PI/4 회전되어 box()와 동일한 축에 정렬되므로 ry만 전달
    A.frustum('glass', 0, y0, 0, w0 * Math.SQRT1_2, d0 * Math.SQRT1_2, w1 * Math.SQRT1_2, d1 * Math.SQRT1_2, y1 - y0, 4, ry, 0xe89a3c, 3.0, 3.9, i === tiers - 1, false);
    // 금빛 사이드 날개 핀
    A.box('metal', 0, y0, 0, w0 + 1.4, (y1 - y0) * 0.98, 4.2, ry, 0xc8862e);
  }
  // 60층 전망대 + 골드 크라운 밴드
  A.box('glass', 0, 238, 0, 34, 9.5, 17, ry, 0xf0b860, 2.8, 3.6);
  A.box('glow', 0, 247.5, 0, 34.6, 1.6, 17.6, ry, 0xffe082);
}
