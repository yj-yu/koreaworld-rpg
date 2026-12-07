// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — city-hall (src/landmarks/index.js에서 무변경 이전)

export function buildCityHall(A) {
  // 전면(남측): 서울도서관 (1926 근대 르네상스 석조 — 열주 포티코 + 시계탑 + 리브 청동 돔)
  A.box('stone', 0, -6, 20, 64, 7.2, 25, 0, 0xcac3b6);
  A.box('stone', 0, 1.2, 20, 60, 13.6, 22, 0, 0xe4ded2);
  // 수평 코니스 띠장 + 리듬 창호 + 필라스터
  A.box('stone', 0, 7.6, 20, 60.8, 0.65, 22.8, 0, 0xeee8dc);
  A.box('stone', 0, 14.4, 20, 61.6, 1.0, 23.4, 0, 0xf0eae0);
  for (const wx of [-24, -18.5, -13, 13, 18.5, 24]) {
    A.box('glass', wx, 3.2, 31.1, 2.8, 3.6, 0.5, 0, 0x5c748c, 2.8, 3.6);
    A.box('glass', wx, 9.2, 31.1, 2.8, 3.8, 0.5, 0, 0x5c748c, 2.8, 3.8);
  }
  // 중앙 돌출 포티코 + 4열주 + 삼각 박공 + 시계탑 드럼 + 리브 녹청 돔
  A.box('stone', 0, 1.2, 31.4, 16, 13.8, 3.2, 0, 0xeae4d8);
  A.box('dark', 0, 1.6, 32.4, 9.6, 6.2, 1.8, 0, 0x1c232d);
  for (const cx of [-6.4, -2.2, 2.2, 6.4]) {
    A.frustum('stone', cx, 1.6, 33.1, 0.52, 0.52, 0.45, 0.45, 12.6, 8, 0, 0xf4efe4, 0, 0, false, false);
  }
  A.box('stone', 0, 15.0, 31.4, 17.0, 1.4, 3.6, 0, 0xf0eae0);
  A.box('stone', 0, 16.4, 31.4, 11.2, 1.4, 3.2, 0, 0xeae4d8);
  A.frustum('stone', 0, 15.0, 20, 6.0, 6.0, 5.6, 5.6, 4.6, 12, 0, 0xe4ded2);
  A.frustum('glow', 0, 17.0, 25.8, 1.35, 1.35, 1.35, 1.35, 0.35, 12, 0, 0xfff3c4);
  A.dome('heritage', 0, 19.6, 20, 5.6, 6.8, 5.6, 14, 6, 0x3b8070, { ribs: 12, ribHex: 0x26594d, lantern: true, lanternHex: 0x3b8070 });
  A.box('glow', 0, 14.2, 32.8, 56, 0.25, 0.25, 0, 0xffd28a);

  // 배면(북측): 서울시청 신청사 — 연속 12단 파도 곡면 캔틸레버 유리 셸 + 대각 다이아그리드 트러스 (68m)
  A.box('stone', 0, -6, -14, 78, 9, 34, 0, 0xbec5cc);
  const tiers = 12;
  const waveZ = t => -14 + Math.pow(t, 1.28) * 16.5; // 남측으로 유려하게 휘어져 나오는 파도 곡선
  const waveW = t => 75 - Math.sin(t * Math.PI * 0.65) * 7.5;
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers, t1 = (i + 1) / tiers;
    const y0 = 3 + t0 * 54.5, h = 54.5 / tiers + 0.35;
    const zc = waveZ((t0 + t1) * 0.5);
    const w = waveW((t0 + t1) * 0.5);
    const d = 32 - t0 * 6.5;
    A.box('glass', 0, y0, zc, w, h, d, 0, 0xc2e2f8, 2.8, 3.6);
    // 수평 알루미늄 스팬드럴 띠
    A.box('metal', 0, y0, zc + d * 0.5 + 0.15, w + 0.4, 0.42, 0.45, 0, 0xd4e0ea);
    // 남측 파도 유리면 대각 다이아그리드 트러스
    if (i % 2 === 0 && i + 2 <= tiers) {
      const yA = 3 + t0 * 54.5, yB = 3 + ((i + 2) / tiers) * 54.5;
      const zA = waveZ(t0) + (32 - t0 * 6.5) * 0.5 + 0.25;
      const zB = waveZ((i + 2) / tiers) + (32 - ((i + 2) / tiers) * 6.5) * 0.5 + 0.25;
      for (let bx = -30; bx < 30; bx += 12) {
        A.beam('metal', bx, yA, zA, bx + 12, yB, zB, 0.22, 0xdce6f0);
        A.beam('metal', bx + 12, yA, zA, bx, yB, zB, 0.22, 0xdce6f0);
      }
    }
  }
  // 최상부 파도 캔틸레버 지붕 셸 + 하늘광장 발광 코브
  A.curvedShell('metal', 0, 58.2, -1, 76, 38, 1.8, 12, 8, 0, (u, v) => Math.cos(u * 2.8) * 5.2 - v * 6.8 + Math.sin(v * 3.1) * 1.4, 0xd4e0ea);
  A.box('glow', 0, 56.2, 13.5, 66, 1.1, 1.4, 0, 0xbae6fd);
  A.box('glow', 0, 36.5, 7.5, 68, 0.55, 0.8, 0, 0x7dd3fc);
}
