// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — worldcup (src/landmarks/index.js에서 무변경 이전)

function addPitchLines(A, y) {
  // Published playing area is 105 × 68 m, measured to the outside of the paint.
  const halfLength = 52.5;
  const halfWidth = 34;
  const line = 0.12;
  const penaltyDepth = 16.5;
  const radius = 9.15;
  const paint = A.rgb(0xf1f1e8);
  const rect = (x0, z0, x1, z1) => {
    A.b.accent.pushQuad(x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0, ...paint);
  };
  rect(-halfLength, -halfWidth, halfLength, -halfWidth + line);
  rect(-halfLength, halfWidth - line, halfLength, halfWidth);
  rect(-line / 2, -halfWidth + line, line / 2, halfWidth - line);

  for (const end of [-1, 1]) {
    const endLine = (near, far, z0, z1) => {
      const a = end * (halfLength - near);
      const b = end * (halfLength - far);
      rect(Math.min(a, b), z0, Math.max(a, b), z1);
    };
    endLine(0, line, -halfWidth + line, halfWidth - line);
    for (const depth of [5.5, penaltyDepth]) {
      const edge = 7.32 / 2 + depth;
      endLine(line, depth - line, -edge, -edge + line);
      endLine(line, depth - line, edge - line, edge);
      endLine(depth - line, depth, -edge, edge);
    }

    // Clip both edges of the penalty arc flush to the outside of the box.
    const penaltyMarkDepth = 11;
    const arcSegments = 12;
    const arcPoint = (r, i) => {
      const limit = Math.acos((penaltyDepth - penaltyMarkDepth) / r);
      const theta = (2 * i / arcSegments - 1) * limit;
      return [end * (halfLength - penaltyMarkDepth - r * Math.cos(theta)),
        y, -end * r * Math.sin(theta)];
    };
    for (let i = 0; i < arcSegments; i++) {
      A.b.accent.pushQuad(...arcPoint(radius - line, i), ...arcPoint(radius - line, i + 1),
        ...arcPoint(radius, i + 1), ...arcPoint(radius, i), ...paint);
    }
  }

  const segments = 32;
  const point = (r, i) => {
    const theta = i * 2 * Math.PI / segments;
    return [r * Math.cos(theta), y, r * Math.sin(theta)];
  };
  for (let i = 0; i < segments; i++) {
    A.b.accent.pushQuad(...point(radius - line, i), ...point(radius - line, i + 1),
      ...point(radius, i + 1), ...point(radius, i), ...paint);
  }
}

export function buildWorldCup(A) {
  // 서울월드컵경기장 — 한국 전통 방패연 · 소반형 인장막 지붕 + 16개 마스트
  A.frustum('stone', 0, -6, 0, 102, 92, 102, 92, 14, 16, 0, 0xcac8c2, 0, 0, true, false);
  A.ringShell('stone', 0, 8, 0, 74, 100, 92, 106, 18, 16, 0.90, 0, 0xdcdad2);
  // 녹색 천연잔디 피치
  const pitchBottom = 8.2;
  const pitchThickness = 0.8;
  A.box('accent', 0, pitchBottom, 0, 108, pitchThickness, 74, 0, 0x2f8545);
  addPitchLines(A, pitchBottom + pitchThickness + 0.02);
  // 팔각 방패연 백색 인장막 지붕 (오픈 중앙 스카이 오큘러스)
  A.ringShell('accent', 0, 27, 0, 52, 114, 54, 110, 4.2, 8, 0.90, Math.PI / 8, 0xf8fafc);
  // 16개 경사 대형 백색 철골 마스트 & 케이블 스테이
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bx = Math.cos(a) * 102, bz = Math.sin(a) * 102 * 0.90;
    const tx = Math.cos(a) * 108, tz = Math.sin(a) * 108 * 0.90;
    A.beam('metal', bx, 8, bz, tx, 52, tz, 0.85, 0xf1f5f9);
    A.beam('metal', tx, 50, tz, Math.cos(a) * 58, 30, Math.sin(a) * 58 * 0.90, 0.32, 0xcbd5e1);
  }
  A.ringShell('glow', 0, 26.5, 0, 51.5, 53.5, 51.5, 53.5, 1.1, 8, 0.90, Math.PI / 8, 0xbae6fd);
}
