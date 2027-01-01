// 은평한옥마을 삼각산금암미술관, 진관사 일주문 (은평구 진관동, 북한산 경사 추종 화강석 기단 + 2층 전통 한옥 미술관 누각 + 보행 통과 일주문 + 야간 처마,석등 조명)

export const make = ({ EUNPYEONG_HANOK_SPEC, localFrame }) => {
  function buildEunpyeongHanok(A) {
    const o = EUNPYEONG_HANOK_SPEC, cx = o.cx, mz = o.mz, gz = o.gz;
    const { V, box, boxes, col, stairs } = localFrame(A, o.ry);

    // 1) 북한산 자락 HDEM 경사 정합 화강석 기단,옹벽,중정,담장,별채,일주문 상부 + 진입 계단
    boxes(o.plinth);
    stairs(cx - 2.3, cx + 2.3, 12.2, 1, 2.35, 1.85, 0.45, 0xd4cdc0);
    stairs(cx - 2.6, cx + 2.6, 4.2, -1, 1.85, 1.55, 0.45, 0xd4cdc0);

    // 2) 삼각산금암미술관 2층 한옥 누각 본관 (1F 툇마루 열주 + 한지 창호 + 2F 누각 계자난간 + 중층 팔작 기와지붕)
    const y1 = 1.55, h1 = 3.7, y1T = y1 + h1;
    for (const lx of o.c1x) for (const lz of o.c1z) {
      if (lx !== o.c1x[0] && lx !== o.c1x[4] && lz !== o.c1z[0] && lz !== o.c1z[3]) continue;
      box('stone', cx + lx, y1, mz + lz, 0.62, 0.28, 0.62, 0xd8d1c4);
      col(cx + lx, y1 + 0.26, mz + lz, 0.22, h1 - 0.26, 0x6f4328);
    }
    box('heritage', cx, y1 + 0.16, mz, 15.2, 0.28, 10.6, 0x7c5030);
    box('heritage', cx, y1 + 0.44, mz, 13.4, h1 - 0.72, 8.6, 0x5d3822);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const wx = cx + (o.c1x[k] + o.c1x[k + 1]) * 0.5;
        box('glass', wx, y1 + 0.95, mz + s * 4.35, 2.55, 2.15, 0.12, 0xd8cbb0, 1.4, 1.4);
        box('heritage', wx, y1 + 2.02, mz + s * 4.42, 2.65, 0.08, 0.08, 0x5c3620);
      }
      box('heritage', cx, y1T - 0.34, mz + s * 5.0, 15.6, 0.34, 0.34, 0x6e4327);
      box('glow', cx, y1T - 0.14, mz + s * 5.5, 15.8, 0.16, 0.18, 0xffd68e);
    }
    A.koreanRoof(...V(cx, y1T + 0.62, mz), 18.4, 13.2, 2.35, o.ry, 0x2f353c, 0x6a4329, 0x4b535d);

    const y2 = y1T + 1.5, h2 = 3.2, y2T = y2 + h2;
    box('heritage', cx, y2 - 0.28, mz, 12.6, 0.32, 8.2, 0x6c4228);
    for (const s of [-1, 1]) {
      box('heritage', cx, y2 + 0.04, mz + s * 3.9, 12.2, 0.2, 0.18, 0x74462a);
      box('heritage', cx, y2 + 0.72, mz + s * 3.9, 12.4, 0.14, 0.22, 0x825030);
      box('heritage', cx + s * 6.05, y2 + 0.04, mz, 0.18, 0.2, 7.8, 0x74462a);
      box('heritage', cx + s * 6.05, y2 + 0.72, mz, 0.22, 0.14, 8.0, 0x825030);
      box('glow', cx, y2T - 0.14, mz + s * 4.35, 12.8, 0.16, 0.18, 0xffdc96);
    }
    for (const lx of o.c2x) for (const lz of o.c2z) {
      if (lx !== o.c2x[0] && lx !== o.c2x[3] && lz !== o.c2z[0] && lz !== o.c2z[2]) continue;
      col(cx + lx, y2, mz + lz, 0.2, h2, 0x744529);
    }
    box('heritage', cx, y2 + 0.16, mz, 10.2, h2 - 0.5, 6.0, 0x5c3721);
    for (let k = 0; k < 3; k++) {
      const wx = cx + (o.c2x[k] + o.c2x[k + 1]) * 0.5;
      for (const s of [-1, 1]) box('glass', wx, y2 + 0.85, mz + s * 3.06, 2.35, 1.7, 0.12, 0xe2d4b8, 1.2, 1.2);
    }
    A.koreanRoof(...V(cx, y2T + 0.58, mz), 15.2, 10.6, 3.35, o.ry, 0x2b3138, 0x5e3c26, 0x4f5862);
    A.koreanRoof(...V(cx + 6.6, 5.15, 5.5), 6.4, 7.2, 1.85, o.ry, 0x30363e, 0x6c452c, 0x4d5560);

    // 3) 진관사 일주문 기둥,활주,석등 + 곡선 팔작 기와지붕 (중앙 4.4m 보행 통과 개방)
    const gy = 2.35, gh = 4.35;
    for (const s of [-1, 1]) {
      const px = cx + s * 2.55, lx = cx + s * 3.85;
      box('stone', px, -1.5, gz, 1.35, gy + 1.85, 1.55, 0xcac3b6);
      box('stone', px, gy + 0.35, gz, 0.95, 0.38, 0.95, 0xded8cc);
      col(px, gy + 0.72, gz, 0.34, gh - 0.72, 0x9c2d20);
      for (const sz of [-1.25, 1.25]) {
        box('stone', px, -1.2, gz + sz, 0.58, gy + 1.45, 0.58, 0xd0c9bc);
        col(px, gy + 0.25, gz + sz, 0.15, gh - 0.65, 0x86281d);
      }
      box('stone', lx, -0.5, gz + 1.9, 0.78, 2.85, 0.78, 0xcac3b6);
      box('stone', lx, 2.35, gz + 1.9, 0.44, 1.05, 0.44, 0xd8d2c6);
      box('glow', lx, 3.4, gz + 1.9, 0.48, 0.48, 0.48, 0xffe09c);
      box('stone', lx, 3.88, gz + 1.9, 0.92, 0.28, 0.92, 0xc8c1b4);
    }
    A.koreanRoof(...V(cx, gy + gh + 0.55, gz), 10.2, 5.2, 2.75, o.ry, 0x2d333a, 0x265e48, 0x505862);
  }

  return buildEunpyeongHanok;
};
