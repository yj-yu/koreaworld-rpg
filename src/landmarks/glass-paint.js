// The picture of the shared landmark glass. Its own file, so the landmark core stays small.
const GLASS_TEX_N = 4;
const glassPaneSeed = (r, c) => ((r * 31 + c * 17 + 9) * 1103515245) >>> 0;
const glassPaneLit = seed => (seed % 100) < 30; // 밤 불 켜진 패널 9/16 → 5/16 (2026-12-10 사용자: 밤 창문이 너무 많이 켜짐)
// 수면: 소등(발광 0) 유리 패널 중앙 텍셀 고정 UV, UV 미분 0 → 밉 0,탄젠트 0(노멀맵 무효) → 매끈한 반사면 (추가 재질,Draw Call 0)
export const WATER_UV = (() => {
  for (let r = 0; r < GLASS_TEX_N; r++) for (let c = 0; c < GLASS_TEX_N; c++) {
    if (!glassPaneLit(glassPaneSeed(r, c))) return [(c + 0.5) / GLASS_TEX_N, 1 - (r * 64 + 39) / 256];
  }
  return [0.0, 0.0];
})();

// Draws the colour and the lit panes of the shared glass into two canvases.
export function paintGlass() {
  const S = 256, N = GLASS_TEX_N, B = S / N;
  const dc = document.createElement('canvas'); dc.width = S; dc.height = S;
  const dg = dc.getContext('2d', { alpha: false });
  const ec = document.createElement('canvas'); ec.width = S; ec.height = S;
  const eg = ec.getContext('2d', { alpha: false });

  dg.fillStyle = '#a2b2c0';
  dg.fillRect(0, 0, S, S);
  eg.fillStyle = '#000000';
  eg.fillRect(0, 0, S, S);

  for (let r = 0; r < N; r++) {
    const y = r * B;
    // 층간 스팬드럴 대역
    dg.fillStyle = '#6c7c8c';
    dg.fillRect(0, y, S, 13);
    dg.fillStyle = '#d4dde6';
    dg.fillRect(0, y + 13, S, 2);

    for (let c = 0; c < N; c++) {
      const x = c * B;
      const seed = glassPaneSeed(r, c);
      const tone = (seed % 3 === 0) ? ['#b2cce0', '#84a4bf'] : (seed % 3 === 1 ? ['#c2d8ea', '#94b2cc'] : ['#a8c0d6', '#7b98b2']);
      const grd = dg.createLinearGradient(0, y + 16, 0, y + B - 2);
      grd.addColorStop(0, tone[0]);
      grd.addColorStop(1, tone[1]);
      dg.fillStyle = grd;
      dg.fillRect(x + 3, y + 16, B - 6, B - 18);

      // 상단 유리 하이라이트 + 멀리언
      dg.fillStyle = 'rgba(255,255,255,0.22)';
      dg.fillRect(x + 3, y + 16, B - 6, 7);
      dg.fillStyle = '#dbe4ec';
      dg.fillRect(x, y, 3, B);
      dg.fillRect(x + B - 2, y, 2, B);

      if (glassPaneLit(seed)) {
        eg.fillStyle = (seed % 7 === 0) ? '#bfe2ff' : (seed % 3 === 0 ? '#ffe8b5' : '#ffd28a');
        eg.fillRect(x + 5, y + 18, B - 10, B - 22);
      }
    }
  }

  return [dc, ec];
}
