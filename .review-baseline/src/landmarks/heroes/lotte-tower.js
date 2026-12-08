// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — lotte-tower (src/landmarks/index.js에서 무변경 이전)

// ── 15대 서울 랜드마크 정밀 건축 빌더 ──────────────────────────────
export function buildLotteTower(A) {
  // 기단 & 롯데월드몰 저층부 (반경 <= 38m로 남측 서비스도로 이격)
  A.box('stone', 0, -5, 0, 74, 8, 74, 0, 0xd8dde3);
  A.frustum('glass', 0, 3, 0, 35, 35, 33, 33, 22, 8, 0, 0xc8dcf0, 3.2, 4.0);
  // 555m 테이퍼 팔각 본체 + 다이아그리드 외골격 (10단)
  const tiers = 10, baseH = 25, shaftTop = 472;
  const rAt = t => 32 * Math.pow(1 - t * 0.63, 0.86);
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers, t1 = (i + 1) / tiers;
    const y0 = baseH + (shaftTop - baseH) * t0;
    const y1 = baseH + (shaftTop - baseH) * t1;
    const r0 = rAt(t0), r1 = rAt(t1);
    A.frustum('glass', 0, y0, 0, r0, r0, r1, r1, y1 - y0, 8, 0, 0xdcebf7, 3.2, 4.2, i === tiers - 1, false);
    A.frustum('metal', 0, y0 - 0.5, 0, r0 + 0.35, r0 + 0.35, r0 + 0.35, r0 + 0.35, 1.1, 8, 0, 0xb8c6d4, 0, 0, false, false);
    // X자 다이아그리드 철골 리브 (8면)
    for (let s = 0; s < 8; s++) {
      const a0 = (s / 8) * Math.PI * 2 + Math.PI / 8;
      const a1 = ((s + 1) / 8) * Math.PI * 2 + Math.PI / 8;
      const x0a = Math.cos(a0) * (r0 + 0.3), z0a = Math.sin(a0) * (r0 + 0.3);
      const x0b = Math.cos(a1) * (r0 + 0.3), z0b = Math.sin(a1) * (r0 + 0.3);
      const x1a = Math.cos(a0) * (r1 + 0.3), z1a = Math.sin(a0) * (r1 + 0.3);
      const x1b = Math.cos(a1) * (r1 + 0.3), z1b = Math.sin(a1) * (r1 + 0.3);
      A.beam('metal', x0a, y0, z0a, x1b, y1, z1b, 0.38, 0xcad6e2);
      A.beam('metal', x0b, y0, z0b, x1a, y1, z1a, 0.38, 0xcad6e2);
    }
  }
  // 472m~555m 시그니처 갈라진 유리 랜턴 크라운 + 야간 발광 스파인
  A.splitArcWall('glass', 0, 472, 0, 12.2, 12.2, 3.8, 3.8, 83, -0.45 * Math.PI, 0.45 * Math.PI, 4, 2.2, 0, 0xe8f4ff, 3.0, 4.0);
  A.splitArcWall('glass', 0, 472, 0, 12.2, 12.2, 3.8, 3.8, 83, 0.55 * Math.PI, 1.45 * Math.PI, 4, 2.2, 0, 0xe8f4ff, 3.0, 4.0);
  A.box('glow', 0, 474, 0, 1.8, 76, 6.2, 0, 0xd8f3ff);
  A.box('glow', 0, 553.5, 0, 1.6, 2.5, 1.6, 0, 0xff453a);
}
