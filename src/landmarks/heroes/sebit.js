// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — sebit (src/landmarks/index.js에서 무변경 이전)

export function buildSebit(A) {
  // 반포 한강 세빛섬 3개 빛의 꽃봉오리 인공섬 (수위 y=0 기준, waterY=5.5m)
  const islands = [
    [-34, 28, 24, 22, 0x38bdf8], // 가빛섬
    [42, -22, 19, 17, 0xf472b6], // 채빛섬
    [-36, -34, 15, 13, 0xfbbf24], // 솔빛섬
  ];
  for (const [ix, iz, rad, h, ledHex] of islands) {
    A.frustum('accent', ix, -2.0, iz, rad + 2.5, rad + 2.5, rad + 2.0, rad + 2.0, 2.8, 16, 0, 0xe2e8f0);
    A.frustum('glass', ix, 0.8, iz, rad * 0.85, rad * 0.85, rad * 0.56, rad * 0.56, h * 0.55, 12, 0, 0xcbe8f8, 3.0, 3.6);
    A.frustum('glass', ix, 0.8 + h * 0.55, iz, rad * 0.56, rad * 0.56, rad * 0.14, rad * 0.14, h * 0.45, 12, 0, 0xe2f2ff, 3.0, 3.6);
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      A.beam('glow', ix + Math.cos(a) * rad * 0.88, 1.2, iz + Math.sin(a) * rad * 0.88, ix + Math.cos(a) * rad * 0.18, h + 0.5, iz + Math.sin(a) * rad * 0.18, 0.42, ledHex);
    }
  }
  // 섬 연결 보행 교량 (가빛↔채빛↔솔빛)
  A.beam('metal', -34, 1.4, 28, 42, 1.4, -22, 1.4, 0xd8dee6);
  A.beam('metal', -34, 1.4, 28, -36, 1.4, -34, 1.4, 0xd8dee6);
}
