// 급행 전동차(ITX 종류) 정밀 모델. 기관차 없이 양 끝이 운전실인 간선 전동차이고, 차체는 무궁화 객차와 같은 길이로 둔다.
//   치수(길이 23.5 m, 폭 3.1 m, 지붕 3.75 m), 앞면 기울기, 색은 추정이다. 띠 색은 종류를 구분하려는 것이고 상표, 글자, 운영사 도장은 넣지 않는다.
//   이름 뒤 '@1', '@2', '@3' = 띠 색 번호 (timetable/stock.js의 accent)
import { mat, section } from './rail-kit.js';
import { aircon, bogie, cap, coachBody, coupler, gangway, lampUnit, outline, pantograph, sideNo, under } from './train-models.js';

export const ITX_L = 23.5, NOSE = 2.1;
const W = 3.1, H = 3.75, Y0 = 1.0, YR = 3.25, WIN = [1.8, 2.66];
const BODY = mat(.74, .75, .76, .32, .08), BAND = mat(.03, .033, .04, .3, .1), MASK = mat(.012, .013, .015, .2, .1), SKIRT = mat(.1, .105, .11, .6, .2), ROOF = mat(.3, .31, .325, .6, .15);
const LAMP = mat(1, .95, .8, .1, 0, 1), RED = mat(.75, .02, .015, .15, 0, 1.4), OFF = mat(.3, .3, .29, .2, .2), RUBBER = mat(.012, .012, .013, .85, 0), MARK = mat(.05, .06, .075, .5);
export const ACCENTS = [null, mat(.36, .03, .035, .35, .05), mat(.02, .2, .17, .35, .05), mat(.42, .1, .015, .35, .05)];

// 코: 몸통 단면을 앞으로 가며 좁히고 지붕을 낮춘다. t 0 몸통, 1 앞 끝
const shape = (S, t, z) => outline(S).map(([x, y]) => {
  const f = (y - Y0) / (H - Y0), drop = .3 * t ** 1.7, back = f > .35 ? (f - .35) * 1.25 * t : 0; // 앞 유리가 뒤로 눕는다
  return [x * (1 - .17 * t ** 2.2), Y0 - .12 * t + (y - Y0) * (1 - drop), z + NOSE * t - back];
});
function nose(k, S, z, accent, tail) {
  const T = k.lite ? [0, .55, 1] : k.fine ? [0, .15, .3, .45, .6, .72, .83, .92, 1] : [0, .3, .55, .8, 1], R = T.map(t => shape(S, t, z));
  // 고리마다 점 높이로 칠한다: 옆 창 띠가 앞 유리로 이어지고 허리에 가는 띠 색
  const half = outline(S), paint = (i, j) => { const n = half.length, a = half[n - 1 - j % n][1], b = half[(2 * n - 2 - j) % n][1], y = (a + b) / 2; return y > YR ? (T[i + 1] > .5 ? MASK : ROOF) : y > WIN[0] ? BAND : y > 1.44 ? BODY : y > 1.28 ? accent : BODY; };
  k.grid(R.map(q => [...q].reverse()), paint, { crease: 50 });
  const f = R.at(-1), top = f.reduce((m, p) => Math.max(m, p[1]), 0), at = y => { let b = f[0]; for (const p of f) if (Math.abs(p[1] - y) < Math.abs(b[1] - y)) b = p; return b; };
  k.fan(f, BODY);
  // 앞면: 검은 유리 판, 아래쪽 띠, 전조등
  const face = (x, y0, y1, m, o) => { const a = at(y0)[2] + o, b = at(y1)[2] + o; k.quad([-x, y0, a], [x, y0, a], [x * .93, y1, b], [-x * .93, y1, b], m); };
  face(1.16, 1.86, top - .12, MASK, .05); face(1.2, 1.22, 1.36, accent, .03);
  if (!k.lite) k.box(0, (1.9 + top) / 2 - .06, (at(1.9)[2] + at(top - .14)[2]) / 2 + .07, .05, .5, .05, RUBBER, .006);
  k.sides(() => { const zf = at(1.6)[2]; if (k.lite) k.box(.92, 1.6, zf + .03, .34, .16, .05, tail ? RED : LAMP); else { lampUnit(k, 1.02, 1.6, zf + .04, .095, tail ? RED : LAMP); lampUnit(k, .77, 1.6, zf + .04, .07, tail ? OFF : LAMP); } });
  k.box(0, .62, z + NOSE - .42, 2.5, .62, .5, SKIRT, .06); coupler(k, z + NOSE + .02, .7);
}

/** head 1이면 +z 끝이 운전실, 0이면 가운데 차. tail이면 뒤쪽 운전실이라 붉은 등 */
export function itx(k, head, tail, tag) {
  const accent = ACCENTS[+tag] || ACCENTS[1], L = head ? ITX_L - NOSE : ITX_L, z = head ? -NOSE / 2 : 0, a = L / 2;
  k.at({ z }, () => {
    const S = coachBody(k, { L, W, h: H, y0: Y0, yr: YR, w0: WIN[0], w1: WIN[1], cuts: [1.28, 1.44, ...WIN], bands: [[Y0, 1.28, BODY], [1.28, 1.44, accent], [1.44, WIN[0], BODY], [WIN[0], WIN[1], BAND], [WIN[1], YR, BODY]], doorM: accent, glassFill: BAND, doorWin: [1.8, 2.6], n: head ? 9 : 10, pitch: 1.0, blinds: true, rim: RUBBER, roof: ROOF, doorW: 1.0 });
    k.ends(sz => { if (head && sz > 0) return; cap(k, S, a + .01, SKIRT); gangway(k, a, 1.34, 1.06, 3.1, .36); });
    sideNo(k, S, head ? '01' : '03', -a + 1.9, 1.6, .16, MARK);
    aircon(k, -a * .55, H - .07, 3.2, 1.8, ROOF, 2); aircon(k, a * .45, H - .07, 3.2, 1.8, ROOF, 2);
    if (!head) pantograph(k, 0, H - .03, 1);
    under(k, [[-4.8, 2.4, .54, 'box'], [-1.6, 2.8, .54, 'vent'], [1.7, 2.4, .54, 'box'], [4.5, 1.8, .46, 'tank']], 1.32);
  });
  if (head) nose(k, section(W / 2, Y0, YR, H, { cuts: [1.28, 1.44, ...WIN], tuck: .12, n: k.lite ? 5 : 10 }), ITX_L / 2 - NOSE, accent, tail);
  for (const q of [-ITX_L / 2 + 3.3, ITX_L / 2 - (head ? 4.6 : 3.3)]) bogie(k, q, { base: 2.4, x: 1.02 });
}
