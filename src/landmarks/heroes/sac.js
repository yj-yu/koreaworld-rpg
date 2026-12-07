// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — sac (src/landmarks/index.js에서 무변경 이전)

export function buildSac(A) {
  // 서초 예술의전당 오페라하우스 — 갓(전통 관모) 실루엣
  A.frustum('stone', 0, -6, 0, 44, 44, 42, 42, 9, 20, 0, 0xd4cec2);
  A.frustum('stone', 0, 3, 0, 29, 29, 28, 28, 13, 20, 0, 0xe2dcd0);
  A.frustum('glass', 0, 4, 0, 29.6, 29.6, 29.6, 29.6, 10, 20, 0, 0x7290ac, 3.0, 3.8, false, false);
  // 넓은 원형 갓 챙(brim)
  A.ringShell('accent', 0, 16, 0, 21, 41.5, 22, 39.5, 2.8, 24, 1.0, 0, 0xedeae2);
  // 상단 갓 모자(crown)
  A.frustum('glass', 0, 18.5, 0, 22.5, 22.5, 17.5, 17.5, 24.5, 20, 0, 0xc8baa4, 3.2, 4.0);
  A.ringShell('metal', 0, 43, 0, 14, 19.5, 13, 18.5, 2.5, 20, 1.0, 0, 0xb8a890);
  A.frustum('glow', 0, 42.2, 0, 18.2, 18.2, 18.2, 18.2, 1.2, 20, 0, 0xfde68a);
}
