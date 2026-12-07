// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — jamsil-stadium (src/landmarks/index.js에서 무변경 이전)

export function buildJamsilStadium(A) {
  // 조선 백자 곡선형 올림픽주경기장 (DEM 요철 대비 -7m 스커트 + +14m 플린스)
  A.frustum('stone', 0, -7, 0, 96, 80, 96, 80, 20, 28, 0, 0xc8c4ba, 0, 0, true, false);
  // 백자 외벽 사발 셸
  A.ringShell('accent', 0, 12, 0, 74, 92, 92, 114, 24, 32, 0.84, 0, 0xf2efe8);
  // 캔틸레버 상부 지붕 링
  A.ringShell('accent', 0, 36, 0, 68, 118, 70, 120, 3.2, 32, 0.84, 0, 0xf8fafc);
  // 32개 외곽 수직 백자 리브 기둥
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    A.beam('stone', Math.cos(a) * 92, 12, Math.sin(a) * 92 * 0.84, Math.cos(a) * 116, 37, Math.sin(a) * 116 * 0.84, 1.1, 0xe4e0d8);
  }
  // 내부 육상 트랙 & 잔디 구장
  A.frustum('heritage', 0, 12.6, 0, 72, 60, 72, 60, 0.8, 24, 0, 0xb8523e);
  A.box('accent', 0, 13.2, 0, 96, 0.6, 62, 0, 0x2d7a42);
  // 1988 서울올림픽 성화대 (남측 개방구)
  A.frustum('metal', 0, 12, 96, 3.5, 3.5, 6.2, 6.2, 26, 10, 0, 0xd8dee6);
  A.frustum('glow', 0, 38, 96, 4.5, 4.5, 1.2, 1.2, 5.5, 8, 0, 0xff7b29);
}
