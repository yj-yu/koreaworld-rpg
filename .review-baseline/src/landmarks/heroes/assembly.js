// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — assembly (src/landmarks/index.js에서 무변경 이전)

export function buildAssembly(A) {
  // 여의도 의사당 화강석 기단 + 정면 대계단
  A.box('stone', 0, -6, 0, 96, 15, 76, 0, 0xdcd7cd);
  A.box('stone', 0, -2, 42, 44, 10, 14, 0, 0xe8e4da);
  // 내부 청동 커튼월 본체
  A.box('glass', 0, 9, 0, 80, 20, 60, 0, 0x7c8b96, 3.2, 4.0);
  // 24개 팔각 화강석 열주 (전후 8열 × 좌우 6열)
  for (let i = -3.5; i <= 3.5; i += 1) {
    A.frustum('stone', i * 11.4, 9, 34, 1.3, 1.3, 1.2, 1.2, 20, 8, 0, 0xf2eee4, 0, 0, false, false);
    A.frustum('stone', i * 11.4, 9, -34, 1.3, 1.3, 1.2, 1.2, 20, 8, 0, 0xf2eee4, 0, 0, false, false);
  }
  for (let j = -2; j <= 2; j += 1) {
    A.frustum('stone', -44, 9, j * 12, 1.3, 1.3, 1.2, 1.2, 20, 8, 0, 0xf2eee4, 0, 0, false, false);
    A.frustum('stone', 44, 9, j * 12, 1.3, 1.3, 1.2, 1.2, 20, 8, 0, 0xf2eee4, 0, 0, false, false);
  }
  // 상부 엔타블러처 + 팔각 석조 드럼 + 시그니처 24리브 청록색 돔 (58m)
  A.box('stone', 0, 29, 0, 94, 4.5, 74, 0, 0xe4e0d6, 0, 0, true);
  A.frustum('stone', 0, 33.5, 0, 23, 23, 22, 22, 8, 8, 0, 0xdcd8ce);
  A.dome('heritage', 0, 41.5, 0, 21.5, 16.5, 21.5, 24, 8, 0x3b8a78, { ribs: 24, ribHex: 0x265f52, lantern: true, lanternHex: 0x3b8a78 });
}
