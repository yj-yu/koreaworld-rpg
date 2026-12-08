// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — ddp (src/landmarks/index.js에서 무변경 이전)

export function buildDdp(A) {
  // 자하 하디드 비정형 유선형 알루미늄 3개 매스 (알림터 · 배움터 · 살림터) + 테이퍼 언더컷 + 야간 LED 코브
  const ry = -0.25;
  A.box('stone', 0, -6, 0, 118, 6.4, 66, ry, 0x9ca4ac);
  // 서측 알림터 유선형 알루미늄 셸 (28×20 스무드 법선 곡면 + 가장자리 얇아지는 캔틸레버)
  A.curvedShell('metal', -26, 2.5, -6, 66, 46, 12, 28, 20, ry, (u, v) => {
    const r2 = Math.min(1, u * u * 3.1 + v * v * 3.5);
    return Math.pow(1 - r2, 0.85) * 21.5 + Math.sin(u * 4.2 + v * 1.4) * 2.4;
  }, 0xd8dfe6, (u, v) => {
    const edge = Math.min(1, u * u * 3.6 + v * v * 3.6);
    return 11.5 - edge * 8.2;
  }, true);
  // 동측 살림터 유선형 알루미늄 셸
  A.curvedShell('metal', 28, 2.2, 8, 58, 40, 11, 28, 20, ry, (u, v) => {
    const r2 = Math.min(1, u * u * 3.2 + v * v * 3.5);
    return Math.pow(1 - r2, 0.85) * 18.5 + Math.cos(v * 3.8 - u * 1.2) * 2.1;
  }, 0xcfd7e0, (u, v) => {
    const edge = Math.min(1, u * u * 3.6 + v * v * 3.6);
    return 10.5 - edge * 7.5;
  }, true);
  // 중앙 배움터 연결 캔틸레버 브리지 셸 + 리세스 리본 유리창
  A.curvedShell('metal', 2, 9.5, 1, 44, 24, 4.5, 20, 12, ry, (u, v) => {
    return (1 - Math.min(1, v * v * 3.4)) * 7.5 + Math.sin(u * 3.2) * 1.4;
  }, 0xe0e6ec, (_u, v) => 4.2 - Math.min(1, v * v * 3.4) * 2.4, true);
  A.box('glass', 2, 2.5, 2, 76, 8.2, 24, ry, 0x6286a8, 3.0, 3.6);
  A.box('dark', -24, 1.5, 12, 34, 4.6, 5.5, ry, 0x1b222c);
  // 유선형 야간 LED 코브 라이트 (언더컷 처마·광장 곡선 띠에 밀착)
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const pt = (lx, y, lz) => [lx * cs + lz * sn, y, -lx * sn + lz * cs];
  for (let i = 0; i < 12; i++) {
    const u0 = -0.46 + (i / 12) * 0.92, u1 = -0.46 + ((i + 1) / 12) * 0.92;
    const z0 = 12.2 + Math.cos(u0 * 3.2) * 2.8, z1 = 12.2 + Math.cos(u1 * 3.2) * 2.8;
    const y0 = 6.8 + Math.sin(u0 * 4.2) * 1.4, y1 = 6.8 + Math.sin(u1 * 4.2) * 1.4;
    A.beam('glow', ...pt(u0 * 78, y0, z0), ...pt(u1 * 78, y1, z1), 0.28, 0xbae6fd);
    A.beam('glow', ...pt(u0 * 74, 2.2, z0 + 1.2), ...pt(u1 * 74, 2.2, z1 + 1.2), 0.22, 0xfef3c7);
  }
}
