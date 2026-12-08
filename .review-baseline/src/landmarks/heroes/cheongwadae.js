// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — cheongwadae (src/landmarks/index.js에서 무변경 이전)

export function buildCheongwadae(A) {
  // 청와대 본관 — 북악산 사면 -8m 스커트 + 백색 화강암 대계단·10열주 + 15만장 코발트 청기와 곡선 팔작지붕
  A.box('stone', 0, -8, 0, 86, 10.6, 34, 0, 0xd8d3c7);
  // 남측 의전 대계단 & 화강석 난간
  // [SENTINEL-13b] Tie the ceremonial steps into the existing 10 m DEM approach.
  // The model's upper landing is 2.6 m above its ground anchor.
  const stepCount = 16, stairRun = 14, landingZ = 17, footY = -2.5;
  const tread = stairRun / stepCount, rise = (2.6 - footY) / stepCount;
  for (let i = 0; i < stepCount; i++) {
    const top = 2.6 - i * rise;
    A.box('stone', 0, -4, landingZ + (i + 0.5) * tread,
      22, top + 4, tread, 0, 0xe4dfd4);
  }
  // 중앙 2층 본관 + 리세스 청동 유리창 + 10개 백색 화강석 원주 열주
  A.box('stone', 0, 2.6, -1.5, 44, 10.4, 19, 0, 0xede8de);
  A.box('glass', 0, 3.8, 8.2, 34, 7.6, 1.2, 0, 0x465c74, 2.8, 3.6);
  for (let i = -4.5; i <= 4.5; i += 1) {
    A.frustum('stone', i * 4.4, 2.6, 10.4, 0.56, 0.56, 0.50, 0.50, 10.2, 8, 0, 0xf6f2ea, 0, 0, false, false);
  }
  // 돌출 중앙 현관 캐노피 (독립 청기와 지붕)
  A.box('stone', 0, 2.6, 13.4, 13.5, 4.6, 4.5, 0, 0xeae5db);
  A.box('dark', 0, 3.0, 14.8, 7.8, 3.8, 2.2, 0, 0x1a2028);
  A.koreanRoof(0, 7.6, 13.8, 16.5, 8.2, 2.8, 0, 0x1b4f91, 0x245844, 0x6b9bd2);
  // 본관 처마 야간 경관조명 + 메인 코발트 청기와 곡선 팔작지붕
  A.box('glow', 0, 12.7, 10.9, 42, 0.28, 0.28, 0, 0xffd896);
  A.koreanRoof(0, 13.2, 0, 54, 28, 8.6, 0, 0x1b4f91, 0x245844, 0x6b9bd2);
  // 좌·우 연결 복도(하이픈) + 대칭 별관 날개 (충무실 · 세종실) 열주 & 코발트 청기와 지붕
  for (const side of [-1, 1]) {
    A.box('stone', side * 23, 2.6, 1.2, 9.5, 6.2, 10.5, 0, 0xe8e3d9);
    A.box('stone', side * 35, 2.6, 3.2, 24, 7.4, 16, side * 0.14, 0xebe6dc);
    A.box('glass', side * 35, 3.8, 10.8, 16, 4.6, 1.0, side * 0.14, 0x4b627a, 2.6, 3.2);
    for (let k = -2; k <= 2; k++) {
      const lx = side * 35 + k * 4.4 * Math.cos(side * 0.14);
      const lz = 11.4 - k * 4.4 * Math.sin(side * 0.14);
      A.frustum('stone', lx, 2.6, lz, 0.42, 0.42, 0.38, 0.38, 7.2, 8, 0, 0xf4f0e6, 0, 0, false, false);
    }
    // 열주 상단(9.8m)을 날개 처마 아래 띠장으로 연결하고 띠 밑에 조명을 붙인다.
    A.box('stone', side * 35, 9.75, 3.2, 24.4, 0.55, 17.4, side * 0.14, 0xebe6dc, 0, 0, true);
    A.box('glow', side * 35, 9.56, 11.4, 22, 0.20, 0.22, side * 0.14, 0xffd896);
    A.koreanRoof(side * 35, 10.2, 3.2, 29, 20.5, 5.8, side * 0.14, 0x1b4f91, 0x245844, 0x6b9bd2);
  }
}
