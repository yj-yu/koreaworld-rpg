// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — parc1 (src/landmarks/index.js에서 무변경 이전)

export function buildParc1(A) {
  // 더현대 서울 테라스형 포디움 + 유리 천창 돔
  A.box('stone', 0, -5, 0, 112, 11, 96, -0.35, 0xe8e6e0);
  A.box('glass', 0, 6, 0, 106, 22, 90, -0.35, 0xdcebf7, 3.4, 4.2);
  A.dome('glass', 4, 28, 4, 28, 10, 22, 12, 5, 0xeaf4fc);

  const drawParcTower = (cx, cz, w, h) => {
    // 커튼월 유리 코어
    A.box('glass', cx, 10, cz, w - 3.5, h - 14, w - 3.5, -0.35, 0xc2d8ee, 3.2, 4.0);
    // 시그니처 선홍색 외골격 메가 프레임 (4모서리 + 수평 트러스 + 크라운 포털)
    const ry = -0.35, cs = Math.cos(ry), sn = Math.sin(ry), hw = w * 0.5;
    const red = 0xc81e1e;
    const corners = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]].map(([lx, lz]) => [
      cx + lx * cs + lz * sn,
      cz - lx * sn + lz * cs,
    ]);
    for (const [kx, kz] of corners) {
      A.box('metal', kx, 4, kz, 2.8, h - 4, 2.8, ry, red);
    }
    for (let y = 45; y < h; y += 52) {
      A.box('metal', cx, y, cz, w + 1.8, 2.6, w + 1.8, ry, red);
    }
    // 최상부 붉은 철골 아치 크라운
    A.box('metal', cx, h - 4, cz, w + 2.0, 4.2, 3.0, ry, red);
    A.box('metal', cx, h - 4, cz, 3.0, 4.2, w + 2.0, ry, red);
    A.box('glow', cx, h - 1, cz, w - 2, 1.4, w - 2, ry, 0xfef3c7);
  };
  drawParcTower(-28, 24, 34, 333); // 파크원 타워1 (333m)
  drawParcTower(34, -22, 30, 256); // 파크원 타워2 (256m)
}
