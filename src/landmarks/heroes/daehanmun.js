// 덕수궁 대한문. https://encykorea.aks.ac.kr/Article/E0015362
import { DAEHANMUN_SPEC, localFrame } from '../index.js';

export function buildDaehanmun(A) {
  const o = DAEHANMUN_SPEC, { V, col } = localFrame(A, o.ry);
  const X = o.colX, r = o.colR, H = o.colH + 0.06;
  const green = 0x255a45, red = 0xa22d20, gold = 0xc89d4c, stone = 0xd8d1c4, iron = 0x382b25;
  const box = (x, y, z, w, h, d, color = green, mat = 'heritage') =>
    A.box(mat, ...V(x, y, z), w, h, d, o.ry, color, 0, 0, true);

  // KHS 모델이 오기 전에는 두 디딤판의 상면을 보행 높이와 맞춘다.
  box(0, -0.5, 0, 13.8, 0.6, 7.5, stone, 'stone');
  box(0, -0.5, 4.75, 12, 0.58, 2.02, stone, 'stone');
  for (const z of o.colZ) {
    box(0, H - 0.42, z, 14, 0.45, 0.45);
    for (const x of X) {
      A.frustum('stone', ...V(x, -0.2, z), 0.38, 0.38, 0.35, 0.35, 0.56, 12, 0, stone);
      col(x, 0.35, z, r, H - 0.35);
    }
  }

  // 중앙 기둥열의 쌍여닫이 판문과 띠장.
  for (let i = 0; i < 3; i++) {
    const l = X[i] + r, u = X[i + 1] - r, d = (u - l) / 2;
    for (const x of [l, u]) {
      box(x, 0.12, -d / 2, 0.12, 3.25, d, red);
      for (const y of [0.45, 1.65, 2.85]) box(x, y, -d / 2, 0.16, 0.12, d + 0.04, iron);
    }
    for (let x = l + 0.15; x < u; x += 0.3) box(x, 3.6, 0, 0.06, 0.5, 0.06, red);
  }
  box(0, 3.35, 0, 14, 0.25, 0.35, red);

  // 겹처마와 공포. 중앙 칸에는 서까래를 드러내고 양옆은 소란반자로 마감한다.
  A.koreanRoof(...V(0, H + 0.85, 0), o.roof.w, o.roof.d, o.roof.h, o.ry, 0x343a41, green, 0x4f5761);
  for (let i = 0; i < 3; i++) box(0, H - 0.04 + i * 0.35, 0, 15 + i * 0.75, 0.08, 8.8 + i * 0.45);
  for (let i = -10; i <= 10; i++) {
    const x = i * 0.66;
    box(x, H - 0.25, 0, 0.1, 0.25, 9.3, gold);
    for (const s of [-1, 1]) {
      box(x, H - 0.35, s * 3.75, 0.2, 0.2, 1.5, red);
      if (Math.abs(i) === 7) box(x, H - 0.5, s * 3.3, 1.2, 0.1, 0.18, gold, 'glow');
      if (Math.abs(i) < 5) box(s * 4.5, H - 0.3, x, 4.2, 0.12, 0.1, gold);
    }
  }
  for (const s of [-1, 1]) box(s * 4.5, H - 0.2, 0, 4.2, 0.25, 6.6);
  box(0, H - 0.55, 4.65, 2.8, 1.1, 0.4, red);
  box(0, H - 0.45, 4.85, 2.4, 0.9, 0.1, stone, 'accent');
  // 동쪽에서 오른쪽부터 大漢門으로 읽는다. 글자 획은 36 x 10 격자에 새로 그렸다.
  for (const path of [
    [0,10,0,0,4,0,4,4,0,4], [0,2,4,2], [6,2,10,2], [10,4,6,4,6,0,10,0,10,10,8,10],
    [13,0,15,1], [13,4,15,5], [13,10,15,7], [16,1,23,1], [18,0,18,3], [21,0,21,3], [17,3,22,3,22,5,17,5,17,3], [16,6,23,6], [16,8,23,8], [19,3,19,8,16,10], [19,8,23,10],
    [26,4,36,4], [31,0,31,4,30,7,26,10], [31,4,33,8,36,10],
  ]) {
    const point = i => V((path[i] - 18) * 0.06, H + 0.3 - path[i + 1] * 0.06, 4.91);
    for (let i = 2; i < path.length; i += 2) A.beam('accent', ...point(i - 2), ...point(i), 0.026, iron);
  }
}
