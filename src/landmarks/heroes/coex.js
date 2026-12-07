// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — coex (src/landmarks/index.js에서 무변경 이전)

export function buildCoex(A) {
  const ry = 0.32, cs = Math.cos(ry), sn = Math.sin(ry);
  // 북서측: 코엑스 전시장 + 다면 유리 아트리움 캐노피 + 수평 브리즈솔레이 루버 (-18, -20)
  A.box('stone', -18, -6, -20, 94, 10, 72, ry, 0xc8ced4);
  A.box('glass', -18, 4, -20, 86, 16.5, 64, ry, 0x9ec2e0, 3.2, 3.8);
  // 수평 알루미늄 루버 밴드 + 동측 광장 다면 유리 아트리움
  for (const ly of [8.5, 13.0, 17.5]) {
    A.box('metal', -18, ly, -20, 88.2, 0.55, 66.2, ry, 0xd4dce4);
  }
  A.box('glass', 18, 4, -8, 22, 15, 34, ry, 0xbbe0f8, 2.8, 3.6);
  A.box('glow', 18, 18.6, -8, 22.4, 0.65, 34.4, ry, 0xbae6fd);
  A.curvedShell('metal', -18, 22.2, -20, 98, 74, 1.8, 12, 8, ry, (u, v) => Math.sin(u * 6.2) * 3.8 + Math.cos(v * 4.5) * 2.2, 0xdce4ec);
  A.box('glow', -18, 20.6, -20, 84, 0.65, 2.2, ry, 0xe0f2fe);

  // 남동측: 트레이드타워 (228m, dx=+72, dz=+84) — 4단 계단식 셋백 + 8각 수직 핀 + 기계층 띠 + 야간 크라운
  const tx = 72, tz = 84;
  A.box('stone', tx, -6, tz, 48, 9, 48, ry, 0xc2cad2);
  const tiers = [
    [3, 30.5, 27.5, 86, 0x7c98b4],
    [89, 25.0, 22.2, 66, 0x8aa6c2],
    [155, 19.2, 16.5, 44, 0x9ab6d2],
    [199, 14.5, 12.2, 26, 0xacc8e2],
  ];
  for (const [y0, r0, r1, h, hex] of tiers) {
    A.frustum('glass', tx, y0, tz, r0, r0, r1, r1, h, 8, ry, hex, 3.0, 3.8, true, false);
    A.frustum('metal', tx, y0 - 0.8, tz, r0 + 0.6, r0 + 0.6, r0 + 0.6, r0 + 0.6, 1.6, 8, ry, 0xc4d0dc, 0, 0, false, false);
    // 8모서리 수직 알루미늄 핀 리브
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2 + Math.PI / 8;
      const lx0 = Math.cos(a) * (r0 + 0.35), lz0 = Math.sin(a) * (r0 + 0.35);
      const lx1 = Math.cos(a) * (r1 + 0.35), lz1 = Math.sin(a) * (r1 + 0.35);
      A.beam(
        'metal',
        tx + lx0 * cs + lz0 * sn, y0, tz - lx0 * sn + lz0 * cs,
        tx + lx1 * cs + lz1 * sn, y0 + h, tz - lx1 * sn + lz1 * cs,
        0.38, 0xcad6e2
      );
    }
  }
  A.frustum('glow', tx, 224.2, tz, 12.8, 12.8, 12.8, 12.8, 2.0, 8, ry, 0xfef3c7);
  A.frustum('metal', tx, 226.2, tz, 8.2, 8.2, 4.5, 4.5, 4.5, 8, ry, 0xd8e2ec);
  A.frustum('glow', tx, 230.5, tz, 1.2, 1.2, 0.3, 0.3, 4.0, 6, ry, 0xbae6fd);
}
