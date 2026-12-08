// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — ifc-parc1 (src/landmarks/index.js에서 무변경 이전)

export function buildIfc(A) {
  // IFC Mall 아트리움 포디움 (중심 부근)
  A.box('stone', 18, -5, 12, 74, 9, 58, 0.22, 0xd4d8de);
  A.box('glass', 18, 4, 12, 68, 11, 52, 0.22, 0xcde2f4, 3.2, 4.0);
  // Three IFC (284m, 남측)
  const tx3 = -5, tz3 = 86;
  A.frustum('glass', tx3, 0, tz3, 27, 27, 23, 23, 266, 4, 0.55, 0x9ab8d4, 3.2, 4.0, true, false);
  A.box('metal', tx3, 266, tz3, 33.2, 18, 33.2, 0.55, 0xc4d0dc);
  A.box('glow', tx3, 282, tz3, 31.2, 2.0, 31.2, 0.55, 0xdbeafe);
  // Two IFC (176m, 중앙 북)
  A.frustum('glass', 11, 0, -32, 24, 24, 21, 21, 176, 4, 0.22, 0xa8c2dc, 3.2, 4.0);
  // One IFC (185m, 북동)
  A.frustum('glass', 49, 0, -56, 25, 25, 22, 22, 185, 4, 0.22, 0xb8cee4, 3.2, 4.0);
  // 콘래드 서울 (199m, 동측)
  A.frustum('glass', 102, 0, 12, 26, 22, 22, 18, 199, 6, 0.22, 0xd8d6ce, 3.2, 3.8);
}
