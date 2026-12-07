// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — worldcup (src/landmarks/index.js에서 무변경 이전)

export function buildWorldCup(A) {
  // 서울월드컵경기장 — 한국 전통 방패연 · 소반형 인장막 지붕 + 16개 마스트
  A.frustum('stone', 0, -6, 0, 102, 92, 102, 92, 14, 16, 0, 0xcac8c2, 0, 0, true, false);
  A.ringShell('stone', 0, 8, 0, 74, 100, 92, 106, 18, 16, 0.90, 0, 0xdcdad2);
  // 녹색 천연잔디 피치
  A.box('accent', 0, 8.2, 0, 108, 0.8, 74, 0, 0x2f8545);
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
