// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, seoul-station (src/landmarks/index.js에서 무변경 이전)

function buildExteriorClock(A) {
  // Plaza-facing dial, sized and mounted approximately within the existing facade.
  const x = 37.96, y = 9.15;
  const clock = A.b.dark;
  const ivory = A.rgb(0xeee9d7), ink = A.rgb(0x27292a);
  const polar = (depth, angle, radius) =>
    [depth, y + Math.cos(angle) * radius, Math.sin(angle) * radius];
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
    const innerA = polar(x, a, 0.8), innerB = polar(x, b, 0.8);
    const edgeA = polar(x, a, 0.90), edgeB = polar(x, b, 0.90);
    clock.pushTri(x, y, 0, ...innerA, ...innerB, ...ivory);
    clock.pushQuad(...innerA, ...edgeA, ...edgeB, ...innerB, ...ink);
    clock.pushQuad(...edgeA, ...polar(37.78, a, 0.90), ...polar(37.78, b, 0.90), ...edgeB, ...ink);
  }
  const mark = (angle, start, end, halfWidth, offset = 0.006) => {
    const point = (radius, width) => [
      x + offset,
      y + Math.cos(angle) * radius - Math.sin(angle) * width,
      Math.sin(angle) * radius + Math.cos(angle) * width,
    ];
    clock.pushQuad(...point(start, -halfWidth), ...point(end, -halfWidth),
      ...point(end, halfWidth), ...point(start, halfWidth), ...ink);
  };
  for (let i = 0; i < 12; i++) mark(i * Math.PI / 6, 0.64, 0.73, 0.018);
  mark(-2.13 * Math.PI / 6, -0.12, 0.46, 0.035);
  mark(-8 * Math.PI / 30, -0.12, 0.62, 0.022, 0.009);
}

export function buildSeoulStation(A) {
  // 문화역서울284 (구 서울역, 1925 르네상스 적벽돌+화강석, 동향 정면 +X)
  A.box('stone', 24, -6, 0, 34, 7.2, 62, 0, 0xcac3b8);
  A.box('heritage', 24, 1.2, 0, 22, 12.8, 56, 0, 0x8f3a30); // 적벽돌 본관
  // 수평 화강석 띠장(stringcourse) + 상부 처마 코니스 + 코너 쿈(quoins)
  A.box('stone', 24, 1.2, 0, 22.8, 2.2, 56.8, 0, 0xd8d1c4);
  A.box('stone', 24, 7.8, 0, 22.6, 0.75, 56.6, 0, 0xe4ddd0);
  A.box('stone', 24, 13.6, 0, 23.4, 1.1, 57.4, 0, 0xe8e1d4);
  for (const sz of [-27.8, 27.8]) {
    A.box('stone', 34.8, 1.2, sz, 1.4, 13.0, 1.6, 0, 0xe4ddd0);
  }
  // 좌,우 날개 동측 리듬 아치 창호 베이 (유리창 + 화강석 창틀)
  for (const wz of [-21, -15.5, -10.5, 10.5, 15.5, 21]) {
    A.box('glass', 35.1, 3.8, wz, 0.6, 3.4, 2.8, 0, 0x5c7388, 2.8, 3.4);
    A.box('glass', 35.1, 9.0, wz, 0.6, 3.2, 2.6, 0, 0x5c7388, 2.8, 3.2);
    A.box('stone', 35.2, 12.2, wz, 0.8, 0.55, 3.2, 0, 0xe8e1d4);
  }
  // 동측 중앙 3연 아치 화강석 포티코 + 4열주 + 삼각 박공 페디먼트 + 시계 메달리온 + 차양 캐노피
  A.box('stone', 35.6, 1.2, 0, 4.4, 13.2, 18.4, 0, 0xe2dbd0);
  for (const az of [-5.2, 0, 5.2]) {
    A.box('dark', 37.2, 1.4, az, 1.8, 6.2, 3.2, 0, 0x1a2028);
    A.box('glass', 37.3, 8.8, az, 1.0, 3.2, 3.0, 0, 0x6a8298, 2.6, 3.2);
  }
  for (const cz of [-8.0, -2.7, 2.7, 8.0]) {
    A.frustum('stone', 38.0, 1.4, cz, 0.55, 0.55, 0.48, 0.48, 12.2, 8, 0, 0xf0eae0, 0, 0, false, false);
  }
  // 삼각 페디먼트 + 시계 + 동측 차양 캐노피
  A.box('stone', 37.1, 13.4, 0, 3.4, 2.2, 19.2, 0, 0xebe4d8, 0, 0, true);
  A.box('stone', 36.6, 15.6, 0, 2.8, 1.5, 13.0, 0, 0xe4ddd0);
  A.box('stone', 36.4, 17.1, 0, 2.4, 1.4, 7.2, 0, 0xe4ddd0);
  buildExteriorClock(A);
  A.box('metal', 39.8, 6.8, 0, 4.2, 0.45, 13.5, 0, 0x4b5563);
  A.box('glow', 38.6, 13.8, 0, 0.35, 0.35, 18.0, 0, 0xffd28a);

  // 중앙 비잔틴 청동 녹청 리브 돔 + 12창 아치 석조 드럼 + 큐폴라 랜턴 + 양측 코너 큐폴라
  A.frustum('stone', 24, 14.4, 0, 8.8, 8.8, 8.6, 8.6, 5.8, 12, 0, 0xe0d8cc);
  A.frustum('stone', 24, 19.8, 0, 9.2, 9.2, 9.0, 9.0, 0.75, 12, 0, 0xebe4d8);
  A.frustum('glass', 24, 15.5, 0, 8.85, 8.85, 8.85, 8.85, 3.2, 12, 0, 0x5c768e, 2.2, 3.0, false, false);
  A.dome('heritage', 24, 20.5, 0, 8.8, 9.5, 8.8, 16, 7, 0x3b8070, { ribs: 16, ribHex: 0x26594d, lantern: true, lanternHex: 0x3b8070 });
  for (const side of [-1, 1]) {
    A.frustum('stone', 26, 14.4, side * 22, 3.8, 3.8, 3.6, 3.6, 2.4, 8, 0, 0xe0d8cc);
    A.dome('heritage', 26, 16.8, side * 22, 3.6, 4.4, 3.6, 12, 5, 0x3b8070, { ribs: 8, ribHex: 0x26594d, lantern: true, lanternHex: 0x3b8070 });
  }

  // 서남측 현대식 KTX 아치형 강철,유리 콘코스 + 노출 아치 트러스 리브
  // 원점은 구 서울역 본관(청크 실측 외곽)에 맞추고, KTX 콘코스는 기존 위치(서남 약 107 m)를 유지한다 (위치 추정)
  const KX = -75, KZ = 76;
  A.box('stone', KX, -6, KZ, 62, 8, 52, 0, 0x9aa2ab);
  A.box('glass', KX, 2, KZ, 58, 12.5, 46, 0, 0xa8c6e0, 3.4, 4.0);
  A.curvedShell('accent', KX, 15.2, KZ, 64, 50, 1.4, 8, 10, 0, (_u, v) => Math.cos(v * Math.PI) * 9.5, 0xe2e8f0);
  for (let i = -2; i <= 2; i++) {
    const rx = KX + i * 13;
    for (let s = 0; s < 8; s++) {
      const v0 = -0.5 + s / 8, v1 = -0.5 + (s + 1) / 8;
      A.beam('metal', rx, 14.6 + Math.cos(v0 * Math.PI) * 9.5, KZ + v0 * 50, rx, 14.6 + Math.cos(v1 * Math.PI) * 9.5, KZ + v1 * 50, 0.34, 0xb8c4d0);
    }
  }
}
