// 서울 차량기지 검수고와 창동차량기지 구내 선로(번들 밖, railways.js가 같은 메시에 넣어 그리기 횟수는 늘지 않는다).
// 자리와 크기: 청크 건물 바닥면(공공데이터)에 맞춘 직사각형. 지붕 색, 용마루 수, 환기 지붕, 태양광 줄은 위성사진을 눈으로 대조해 정했다.
// 처마 높이는 대체로 청크 건물 높이를 따르고, 자료가 4 ~ 7 m로 낮은 창동, 신정, 용답은 전동차가 들어가는 높이로 올린 추정이다. 출입문 수와 크기, 벽 색, 창 띠, 내부는 추정.
// 창동 구내 선로는 공개 선로 자료에 없어 위성사진에서 줄 수와 방향만 보고 놓은 추정 배치이며 측량이 아니다.
const PURPLE = [.15, .15, .29], LILAC = [.27, .25, .40], GREEN = [.13, .36, .25], TEAL = [.13, .27, .28], ZINC = [.30, .33, .36], BROWN = [.20, .165, .15], WHITE = [.58, .59, .58];
const BED = [.20, .185, .155], SOLAR = [.05, .065, .10], WALL = [.47, .49, .48], DOOR = [.25, .33, .41], BASE = [.42, .42, .40], GLASS = [.10, .14, .17], TRIM = [.30, .33, .36], HOLE = [.035, .037, .04], PALE = [.42, .44, .46], SKY = [.30, .37, .44], BLUE = [.15, .27, .42], MINT = [.17, .34, .29], VENT = [.52, .54, .54], GREY = [.40, .42, .43], STEEL = [.27, .32, .37], SOOT = [.17, .17, .155];
// o: 바닥 모서리, u: 용마루 방향, l: 그 길이, w: 폭(u의 오른쪽 = [-uz, ux] 방향), n: 박공 수, h: 바닥에서 처마까지,
// c: 박공마다 색(되풀이), s: 태양광 경사면 [첫 면, 둘째 면], v: 환기 지붕, d: 문을 낼 변(0 시작 쪽, 1 끝 쪽, 2 왼쪽, 3 오른쪽), k: 문 수, r: 용마루 높이,
// sky: 유리 천창 [용마루 방향 m, 폭 방향 m, 반 너비], b: 박공마다 폭이 다를 때 그 폭들(합이 w), solid: 청크에 건물이 없어 부딪힘 상자를 여기서 넣는다
export const DEPOT_SHEDS = [
  // 창동: 본 건물과 서쪽 붙임 두 칸, 남쪽 마당으로 문
  { o: [6714.1, -10522.5], u: [.2695, .963], l: 221, w: 75.6, n: 1, h: 10.5, r: 2.2, c: [PURPLE], s: [1, 1], a: PURPLE, d: [1], k: 14 },
  { o: [6662.5, -10425.3], u: [.2695, .963], l: 111.5, w: 17.6, n: 1, h: 8.2, r: .9, c: [PURPLE], s: [1, 1], a: PURPLE, d: [1], k: 3 },
  { o: [6645.4, -10420.7], u: [.2695, .963], l: 42.5, w: 12, n: 1, h: 7.4, r: .6, c: [PURPLE], s: [1, 1], a: PURPLE, d: [1], k: 1 },
  // 수서: 북쪽 유치선에서 들어간다
  { o: [11756.5, 9642.2], u: [.4606, .8876], l: 230, w: 59.2, n: 1, h: 15.6, r: 3, c: [GREEN], s: [1, 1], v: 1, d: [0], k: 9 },
  { o: [11703.8, 9669.9], u: [.4606, .8876], l: 104, w: 18.6, n: 1, h: 13, r: 1.6, c: [GREEN], s: [1, 1], d: [0], k: 3 },
  // 신정: 긴 변을 가로지르는 박공 열 칸
  { o: [-9586, 5900.3], u: [.641, .767], l: 95, w: 207, n: 10, h: 10.8, r: 1.9, c: [TEAL, ZINC, ZINC, TEAL, ZINC, ZINC, TEAL, TEAL, ZINC, TEAL], v: 1, d: [3], k: 14 },
  // 군자: 남쪽 동서 방향 박공 네 칸, 북쪽 남북 방향 두 칸
  { o: [6723.4, 1247.8], u: [1, -.016], l: 96.4, w: 30.8, n: 1, h: 14, r: 2.6, c: [PURPLE], s: [0, 1], v: 1, d: [0], k: 3 },
  { o: [6723.7, 1279], u: [1, -.016], l: 114.6, w: 31.8, n: 1, h: 14.6, r: 2.6, c: [PURPLE], s: [1, 1], v: 1, d: [0], k: 3 },
  { o: [6723.9, 1311.2], u: [1, -.016], l: 115, w: 71.3, n: 2, h: 20, r: 2.8, c: [PURPLE], s: [1, 1], v: 1, d: [0], k: 6 },
  { o: [6741.6, 1034.4], u: [.008, 1], l: 212.6, w: 20.4, n: 1, h: 14, r: 2, c: [WHITE], s: [1, 1], v: 1, d: [0], k: 3 },
  { o: [6779.6, 1118.4], u: [.008, 1], l: 128.6, w: 37.4, n: 1, h: 14, r: 2.4, c: [BROWN], s: [1, 1], v: 1, d: [0], k: 5 },
  // 군자 북쪽(용답)
  { o: [6558.9, 665.7], u: [.357, .934], l: 222, w: 40.6, n: 1, h: 9.6, r: 2, c: [ZINC], s: [1, 1], v: 1, d: [1], k: 6 },
  // 아래 다섯 기지의 처마 10.6 m: 위성사진에서 옆에 선 전동차와 그림자 길이를 견준 추정(8 ~ 10 m). 청크 높이도 set-depot-kind.mjs가 맞춘다
  // 천왕: 북쪽 유치선에서 들어간다
  { o: [-11794.7, 10347], u: [-.0304, .9995], l: 180.7, w: 79.3, n: 4, h: 10.6, r: 2, c: [PALE], s: [1, 1], v: 1, d: [0], k: 12 },
  // 고덕: 동쪽 목에서 들어간다
  { o: [16375.1, -462], u: [.7561, .6544], l: 180.9, w: 79.9, n: 4, h: 10.6, r: 2, c: [PALE], s: [1, 1], v: 1, d: [1], k: 12 },
  // 신내: 서쪽 마당으로 문.
  { o: [11520.1, -5024.9], u: [.9286, .371], l: 180.6, w: 118.7, n: 5, h: 10.6, r: 1.8, c: [SKY], s: [1, 1], v: 1, d: [0], k: 17 },
  // 방화: 남쪽 세 칸은 서쪽 마당으로 문, 북쪽 파란 지붕 일곱 칸(칸 폭은 공공데이터 바닥면 경계와 위성사진의 환기 지붕 자리에서 읽었다)
  { o: [-16160.1, -1400.9], u: [.944, -.330], l: 143.6, w: 74.6, n: 3, h: 10.6, r: 2, c: [BLUE, PALE, PALE], s: [1, 1], d: [0], k: 10 },
  { o: [-16163.2, -1407.5], u: [-.3216, -.9469], l: 90.3, w: 183.6, n: 7, b: [31.4, 29.8, 30.2, 19.8, 20, 20.4, 32], h: 10.6, r: 2, c: [BLUE], s: [1, 1], v: 1, d: [], k: 0 },
  // 방화 서쪽 긴 검사고와 북쪽 작은 차고
  { o: [-16277.1, -1408.4], u: [.9437, -.331], l: 110.4, w: 19.6, n: 1, h: 10.6, r: 1.7, c: [BLUE], v: 1, d: [0], k: 3 },
  { o: [-16324.7, -1504.7], u: [.944, -.3297], l: 40.1, w: 12.7, n: 1, h: 7.9, r: 1.1, c: [BLUE], v: 1, d: [0], k: 2 },
  // 수색: 길이 390 m 정비고(공공데이터에 바닥면이 없어 위성사진 지붕과 둘레 부속 건물 바닥면으로 자리를 잡음, 처마 14 m는 추정), 남쪽 둥근 지붕 차고, 동쪽 긴 낮은 차고
  { o: [-8033.9, -2076.4], u: [.7617, .6479], l: 389, w: 38.6, n: 1, h: 14, r: 2.6, c: [GREY], v: 1, d: [0, 1], k: 5, solid: 1 },
  { o: [-7978.6, -1972.5], u: [.7626, .647], l: 171.6, w: 19, n: 1, h: 10.8, r: 2.4, c: [STEEL], d: [0, 1], k: 3 },
  { o: [-7500.6, -1644.8], u: [.7627, .6468], l: 271, w: 21.1, n: 1, h: 8.4, r: .5, c: [SOOT], d: [0], k: 3 },
  // 지축: 바닥면은 한 덩어리이고, 다섯 부분과 용마루 자리는 위성사진에서 읽었다. 처마 높이는 추정
  { o: [-6024.4, -9331.3], u: [.3827, -.9239], l: 76.8, w: 95, n: 4, b: [22, 20, 30, 23], h: 15, r: 2, c: [BROWN], s: [1, 1], v: 1, d: [], k: 0 },
  { o: [-5979.5, -9190.8], u: [.3827, -.9239], l: 189.5, w: 189, n: 7, b: [37, 25.2, 25.2, 25.2, 25.2, 25.2, 26], h: 13, r: 1.7, c: [ZINC, PALE, PALE, WHITE, PALE, PALE, PALE], s: [1, 1], d: [], k: 0 },
  { o: [-6128.5, -9359.8], u: [.9239, .3827], l: 202.3, w: 34.4, n: 1, h: 12.4, r: 1.6, c: [WHITE], d: [0], k: 4 },
  { o: [-6024.4, -9331.3], u: [.9239, .3827], l: 95.2, w: 13.6, n: 1, h: 12, r: .4, c: [BROWN], d: [], k: 0 },
  { o: [-6041.4, -9286.5], u: [.9239, .3827], l: 93.8, w: 64.7, n: 1, h: 13, r: .6, c: [BROWN], d: [], k: 0, sky: [47.4, 28, 10] },
  // 도봉(의정부 장암동): 유치선 가운데의 보랏빛 검수고와 남동쪽 붙임, 남서쪽 큰 정비고(북쪽 두 칸은 한 단 낮다)와 북쪽 긴 차고. 처마 높이는 그림자와 지축에 견준 추정
  { o: [6665.2, -15224], u: [.4261, -.9047], l: 180.7, w: 80, n: 4, b: [18, 17, 28, 17], h: 10.6, r: 1.7, c: [LILAC], s: [1, 1], v: 1, d: [0], k: 14 },
  { o: [6737.6, -15189.9], u: [.4261, -.9047], l: 30.2, w: 13, n: 1, h: 10.6, r: 1.2, c: [LILAC], s: [1, 1], v: 1, d: [0], k: 2 },
  { o: [6402.2, -14832], u: [.9373, .3484], l: 111, w: 144.1, n: 5, b: [30, 31.8, 29.9, 30.8, 21.6], h: 13, r: 2.2, c: [PALE], s: [1, 1], v: 1, d: [], k: 0, solid: 1 },
  { o: [6415.2, -14867], u: [.9373, .3484], l: 111, w: 37.3, n: 2, b: [19.3, 18], h: 10.6, r: 1.6, c: [PALE], d: [], k: 0, solid: 1 },
  { o: [6527.3, -14967], u: [-.3379, .9412], l: 130, w: 18, n: 1, h: 8.6, r: 1.6, c: [PALE], v: 1, d: [0], k: 2, solid: 1 },
  // 이문: 동서로 가로지르는 박공 여덟 칸과 북쪽으로 이어진 긴 검사고
  { o: [8039.3, -4516.2], u: [.9998, -.019], l: 81, w: 242.5, n: 8, h: 10.6, r: 2.2, c: [MINT], v: 1, d: [], k: 0 },
  { o: [8055.5, -4715.2], u: [.0207, .9998], l: 200, w: 19.5, n: 1, h: 10.6, r: 1.6, c: [MINT], v: 1, d: [0], k: 2 },
];
// 구로차량기지의 원형 건물. 중심과 반지름은 청크 바닥면, 지붕 모양과 북쪽 홈, 남서쪽 낮은 붙임은 위성사진.
// 높이 33 m는 추정: 위성사진에서 지붕이 바닥보다 밀린 거리를 옆 아파트(높이 자료 52.5 m)와 견줬다. 층수, 외벽 판과 창 띠는 추정
export const ROUND = { x: -8885, z: 7748, r: 39.2, h: 33, floors: 7 };
function round(quad, box, gnd) {
  const { x, z, r, h, floors } = ROUND, N = 48, TAU = Math.PI * 2, code = t => t * 1000 + 100;
  const at = (a, d, y) => [x + Math.cos(a) * d, y, z + Math.sin(a) * d];
  let lo = 1e9, sum = 0; for (let i = 0; i < 8; i++) { const p = at(i * TAU / 8, r, 0), g = gnd(p[0], p[2], 0); lo = Math.min(lo, g); sum += g / 8; }
  const top = sum + h, step = (top - lo - 1.2) / floors;
  // 둘레 띠: 바깥에서 볼 때 왼쪽에서 오른쪽(각이 줄어드는 쪽)
  const wall = (a0, a1, n, d, y0, y1, col, k) => { for (let i = 0; i < n; i++) { const p = a1 - (a1 - a0) * i / n, q = a1 - (a1 - a0) * (i + 1) / n, s0 = (a1 - p) * d, s1 = (a1 - q) * d; quad(at(p, d, y0), at(q, d, y0), at(q, d, y1), at(p, d, y1), col, [s0, code(k) + y0 - lo], [s1, code(k) + y0 - lo], [s1, code(k) + y1 - lo], [s0, code(k) + y1 - lo]); } };
  const disc = (a0, a1, n, d0, y0, d1, y1, col, k) => { for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n; quad(at(p, d0, y0), at(q, d0, y0), at(q, d1, y1), at(p, d1, y1), col, [p * d1, code(k) + r - d0], [q * d1, code(k) + r - d0], [q * d1, code(k) + r - d1], [p * d1, code(k) + r - d1]); } };
  wall(0, TAU, N, r, lo - .6, lo + 1.2, BASE, 6);
  for (let f = 0; f < floors; f++) { const y = lo + 1.2 + f * step; wall(0, TAU, N, r, y, y + step * .52, WHITE, 6); wall(0, TAU, N, r - .02, y + step * .52, y + step, GLASS, 4); }
  wall(0, TAU, N, r + .35, top - .1, top + 1, WHITE, 6); disc(0, TAU, N, r - .4, top + 1, r + .35, top + 1, WHITE, 6);
  // 낮은 원뿔 지붕, 가운데 원판은 조금 밝다
  const cone = d => top + .6 + 3 * (1 - d / r);
  disc(0, TAU, N, 15, cone(15), r - .4, cone(r - .4), GREY, 1); disc(0, TAU, N, .01, cone(0) + .3, 15, cone(15) + .3, VENT, 6); wall(0, TAU, N, 15, cone(15), cone(15) + .3, TRIM, 6);
  // 북쪽 홈: 지붕에서 한 단 낮은 옥상과 흰 난간
  const y = cone(16) + .4; box(x, z - 26.8, top - 1, y, 6.6, 10.8, 1, 0, BROWN);
  for (const s of [-1, 1]) box(x + s * 6.8, z - 26.8, top - 1, y + .9, .25, 11, 1, 0, WHITE); box(x, z - 15.9, top - 1, y + .9, 6.6, .25, 1, 0, WHITE);
  // 남서쪽을 감싼 낮은 붙임
  const a0 = TAU * .18, a1 = TAU * .43; wall(a0, a1, 14, 44.6, lo - .6, lo + 1, BASE, 6); wall(a0, a1, 14, 44.6, lo + 1, lo + 3.6, GLASS, 4); wall(a0, a1, 14, 44.6, lo + 3.6, lo + 5, WHITE, 6); disc(a0, a1, 14, r - .1, lo + 5, 44.6, lo + 5, PALE, 6);
  for (const [a, g] of [[a0, 1], [a1, -1]]) { const p = at(a, g > 0 ? 44.6 : r - .1, lo - .6), q = at(a, g > 0 ? r - .1 : 44.6, lo - .6), up = v => [v[0], lo + 5, v[2]]; quad(p, q, up(q), up(p), WHITE, [0, code(6)], [6, code(6)], [6, code(6) + 5], [0, code(6) + 5]); }
}
const near = (x, z, px, pz, R) => (x - px) ** 2 + (z - pz) ** 2 < R * R;

// 부딪힘 상자는 제자리에 한 번만 넣는다(선로 메시를 다시 만들어도 건물은 그대로다)
const blocked = new WeakMap();
function block(S, at, lo, eave) {
  const C = globalThis.__game?.streamer?.collider;
  if (!C?.addExtra) return;
  let done = blocked.get(C); if (!done) blocked.set(C, done = new Set());
  if (done.has(S)) return;
  const q = [at(0, 0, 0), at(S.l, 0, 0), at(S.l, S.w, 0), at(0, S.w, 0)], X = q.map(p => p[0]), Z = q.map(p => p[2]);
  done.add(S); C.addExtra([{ pts: new Float32Array(q.flatMap(p => [p[0], p[2]])), x0: Math.min(...X), z0: Math.min(...Z), x1: Math.max(...X), z1: Math.max(...Z), y: lo - 3, top: eave }]);
}

function shed(quad, gnd, S, close) {
  const { o, u, l, w, n, h, r } = S, P = .45; // P: 원래 건물 벽을 덮도록 내민 두께
  const at = (a, b, y) => [o[0] + u[0] * a - u[1] * b, y, o[1] + u[1] * a + u[0] * b];
  let lo = 1e9, hi = -1e9, sum = 0;
  for (const a of [0, .25, .5, .75, 1]) for (const b of [0, .5, 1]) { const q = at(l * a, w * b, 0), g = gnd(q[0], q[2], 0); lo = Math.min(lo, g); hi = Math.max(hi, g); sum += g / 15; }
  const edge = [0]; for (let i = 0; i < n; i++) edge.push(edge[i] + (S.b ? S.b[i] : w / n));
  const eave = Math.max(sum + h, hi + 5.5), foot = lo - .6, code = t => t * 1000 + 100;
  // 무늬 좌표: x = 면을 따라 m, y = 종류 * 1000 + 100 + 높이나 경사 거리
  const face = (p, q, s, t, col, k, x0, x1, y0, y1) => quad(p, q, s, t, col, [x0, code(k) + y0], [x1, code(k) + y0], [x1, code(k) + y1], [x0, code(k) + y1]);
  for (let i = 0; i < n; i++) {
    const bay = edge[i + 1] - edge[i], b0 = i ? edge[i] : -P - .35, b1 = i < n - 1 ? edge[i + 1] : w + P + .35, bm = edge[i] + bay / 2, col = S.c[i % S.c.length], half = bay / 2, A = -P - .35, B = l + P + .35;
    const top = eave + r, hy = d => eave + r * (1 - d / half); // 용마루에서 d m
    // 두 경사면(위를 보게)
    face(at(A, bm, top), at(B, bm, top), at(B, b0, eave), at(A, b0, eave), col, 1, 0, B - A, 0, half);
    face(at(B, bm, top), at(A, bm, top), at(A, b1, eave), at(B, b1, eave), col, 1, 0, B - A, 0, half);
    // 태양광 줄: 지붕 위 12 cm, 용마루와 처마 여유를 둔다. 창동은 지붕과 같은 보라색 판
    for (const e of [0, 1]) if (S.s?.[e]) {
      const g = e ? 1 : -1, d0 = S.v ? 3.4 : .8, d1 = half - 1.6, y = d => hy(d) + .12, rows = Math.max(1, Math.round((l - 6) / 60)), a0 = 3, step = (l - 6 + 1.4) / rows;
      for (let k = 0; k < rows; k++) {
        const x0 = a0 + k * step, x1 = x0 + step - 1.4, p = at(x0, bm + g * d0, y(d0)), q = at(x1, bm + g * d0, y(d0)), s = at(x1, bm + g * d1, y(d1)), t = at(x0, bm + g * d1, y(d1));
        if (e) face(q, p, t, s, S.a || SOLAR, 2, x1 - x0, 0, 0, d1 - d0); else face(p, q, s, t, S.a || SOLAR, 2, 0, x1 - x0, 0, d1 - d0);
      }
    }
    // 환기 지붕: 용마루를 따라 올린 좁은 박공, 옆면은 루버
    if (S.v) {
      const a0 = 4, a1 = l - 4, W = 1.5, y0 = hy(W) - .1, y1 = top + 1.15, y2 = y1 + .45, X = W + .3;
      for (const g of [-1, 1]) {
        const p = at(a0, bm + g * W, y0), q = at(a1, bm + g * W, y0), s = at(a1, bm + g * W, y1), t = at(a0, bm + g * W, y1);
        if (g > 0) face(p, q, s, t, TRIM, 5, 0, a1 - a0, 0, y1 - y0); else face(q, p, t, s, TRIM, 5, a1 - a0, 0, 0, y1 - y0);
        const c0 = at(a0 - .2, bm, y2), c1 = at(a1 + .2, bm, y2), e1 = at(a1 + .2, bm + g * X, y1), e0 = at(a0 - .2, bm + g * X, y1);
        if (g > 0) face(c1, c0, e0, e1, VENT, 1, 0, a1 - a0, 0, W); else face(c0, c1, e1, e0, VENT, 1, 0, a1 - a0, 0, W);
      }
      for (const [a, g] of [[a0, 1], [a1, -1]]) face(at(a, bm - W * g, y0), at(a, bm + W * g, y0), at(a, bm + W * g, y1), at(a, bm - W * g, y1), TRIM, 3, 0, 2 * W, 0, y1 - y0);
    }
    // 박공 삼각 벽(처마 위)
    for (const [a, g] of [[-P, 1], [l + P, -1]]) {
      const p = at(a, g > 0 ? b0 + .35 : b1 - .35, eave), q = at(a, g > 0 ? b1 - .35 : b0 + .35, eave), m = at(a, bm, top), L = b1 - b0 - .7;
      quad(p, q, m, m, WALL, [0, code(3)], [L, code(3)], [L / 2, code(3) + r], [L / 2, code(3) + r]);
    }
  }
  if (S.sky) {
    const [a, b, e] = S.sky, y = eave - .2, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], up = eave + r + 3;
    for (let i = 0; i < 4; i++) {
      const [p, q] = c[i], [s, t] = c[(i + 1) % 4];
      face(at(a + s * e, b + t * e, y), at(a + p * e, b + q * e, y), at(a + p * e, b + q * e, eave + r + .5), at(a + s * e, b + t * e, eave + r + .5), WHITE, 6, 0, 2 * e, 0, r + .7);
      face(at(a + s * e, b + t * e, eave + r + .5), at(a + p * e, b + q * e, eave + r + .5), at(a + p * e * .3, b + q * e * .3, up), at(a + s * e * .3, b + t * e * .3, up), MINT, 4, 0, 2 * e, 0, e);
    }
    const g = e * .3; face(at(a - g, b + g, up), at(a + g, b + g, up), at(a + g, b - g, up), at(a - g, b - g, up), MINT, 4, 0, 2 * g, 0, 2 * g);
  }
  if (S.solid) block(S, at, lo, eave);
  // 네 벽: 콘크리트 밑단, 골판, 높은 창 띠, 골판, 처마 물받이. 바깥에서 볼 때 왼쪽에서 오른쪽으로
  const cs = [[-P, -P], [l + P, -P], [l + P, w + P], [-P, w + P]];
  // 변: 0 시작 박공, 1 끝 박공, 2 왼쪽 처마, 3 오른쪽 처마
  for (const [side, i, j] of [[0, 0, 3], [1, 2, 1], [2, 1, 0], [3, 3, 2]]) {
    const [a0, b0] = cs[i], [a1, b1] = cs[j], L = Math.hypot(a1 - a0, b1 - b0), da = (a1 - a0) / L, db = (b1 - b0) / L, na = -db, nb = da;
    const pt = (t, y, out = 0) => at(a0 + da * t + na * out, b0 + db * t + nb * out, y);
    const strip = (t0, t1, y0, y1, col, k, out = 0) => face(pt(t0, y0, out), pt(t1, y0, out), pt(t1, y1, out), pt(t0, y1, out), col, k, t0, t1, y0 - lo, y1 - lo);
    const g0 = eave - 2.6, g1 = eave - 1.1, dh = Math.min(5.6, h - 3);
    strip(0, L, foot, lo + 1.1, BASE, 6); strip(0, L, lo + 1.1, g0, WALL, 3); strip(0, L, g0, g1, GLASS, 4); strip(0, L, g1, eave, WALL, 3);
    strip(0, L, eave - .35, eave + .12, TRIM, 6, .38);
    if (!S.d.includes(side)) continue;
    // 선로 문: 문틀, 접이문(일부는 열려 어두운 안쪽이 보임), 문 위 처마판
    const pitch = L / S.k, dw = Math.min(4.7, pitch - .8), y = lo + .02;
    for (let k = 0; k < S.k; k++) {
      const t = (k + .5) * pitch, open = (k * 7 + S.k) % 5 < 2;
      strip(t - dw / 2 - .22, t + dw / 2 + .22, y, y + dh + .25, WHITE, 6, .05);
      if (open) strip(t - dw / 2, t + dw / 2, y, y + dh, HOLE, 6, .09); else strip(t - dw / 2, t + dw / 2, y, y + dh, DOOR, 5, .09);
      if (close) { const p = pt(t - dw / 2 - .4, y + dh + .75, 1.3), q = pt(t + dw / 2 + .4, y + dh + .75, 1.3), s = pt(t + dw / 2 + .4, y + dh + 1.05), v = pt(t - dw / 2 - .4, y + dh + 1.05); quad(p, q, s, v, TRIM, [0, 9], [0, 9], [0, 9], [0, 9]); }
    }
  }
}

// 창동 구내(추정): 묶음마다 곧은 유치선 + 목으로 모이는 부채꼴. [줄 수, 간격, 곧은 구간 시작(가장 서쪽 줄), 길이, 방향, 목 점, 목 방향, 부채가 붙는 쪽(1 끝, 0 시작)]
const AX = [.2745, .9616];
const YARD = [
  [22, 4.3, [6846, -10104], 200, AX, [6857, -10272], [-.25, -.968], 0],
  [16, 4.4, [6744, -10470], 176, AX, [6834, -10128], [.25, .968], 1],
  [14, 5.4, [6698, -10288], 14, AX, [6796, -10160], [.42, .907], 1],
];
// 목에서 나가는 선: 남쪽 4호선 쪽으로
const LEADS = [
  [[6796, -10160], [6822, -10100], [6846, -10030], [6866, -9960], [6888, -9912], [6922, -9874], [6960, -9850]],
  [[6834, -10128], [6850, -10075], [6864, -10010], [6872, -9960], [6893, -9915], [6926, -9878], [6962, -9855]],
  [[6857, -10272], [6844, -10320], [6828, -10380], [6811, -10440]],
];
// 자갈 마당(추정): 가로줄 [서쪽 x, 동쪽 x, z]를 이어 선로 아래를 한 면으로 덮는다. 위성사진에서 구내는 풀 없이 고른 자갈색이다
const APRON = [[6734, 6810, -10484], [6752, 6828, -10410], [6768, 6846, -10350], [6696, 6856, -10286], [6712, 6872, -10246], [6738, 6900, -10208], [6764, 6922, -10164], [6790, 6942, -10116], [6812, 6952, -10070], [6834, 6968, -10010], [6856, 6984, -9950], [6872, 6996, -9902], [6890, 6930, -9880]];
export const YARD_AT = [6846, -10150];
function* yard(quad, gnd, box, tick) {
  let lift = 0;
  // 마당 높이: 10 m 지형 격자의 1 ~ 3 m 잔굴곡을 고른다. 둘레에서 가장 높은 땅을 앞뒤 좌우로 세 번 평균하되 그 자리 땅보다는 늘 높게 둔다
  const rows = [], N = 13;
  for (let j = 0; j + 1 < APRON.length; j++) {
    const a = APRON[j], b = APRON[j + 1], m = Math.ceil((b[2] - a[2]) / 10);
    for (let k = j ? 1 : 0; k <= m; k++) {
      if (tick()) yield;
      const f = k / m, z = a[2] + (b[2] - a[2]) * f, x0 = a[0] + (b[0] - a[0]) * f, x1 = a[1] + 6 + (b[1] - a[1]) * f, g = [], y = [];
      for (let i = 0; i < N; i++) { const x = x0 + (x1 - x0) * i / (N - 1); g.push(gnd(x, z, 0)); y.push(Math.max(g[i], ...[-9, 0, 9].flatMap(p => [-9, 0, 9].map(q => gnd(x + p, z + q, 0))))); }
      rows.push({ x0, x1, z, g, top: y, y });
    }
  }
  for (let n = 0; n < 3; n++) {
    const next = rows.map((r, j) => r.y.map((v, i) => {
      let t = 0, c = 0; for (let p = Math.max(0, j - 1); p <= Math.min(rows.length - 1, j + 1); p++) for (let q = Math.max(0, i - 1); q <= Math.min(N - 1, i + 1); q++) { t += rows[p].y[q]; c++; }
      return Math.max(t / c, r.top[i]);
    }));
    rows.forEach((r, j) => { r.y = next[j]; });
  }
  // 다듬은 마당 높이를 읽는다(마당 밖은 가장 가까운 가장자리와 땅 중 높은 쪽)
  const pad = (x, z) => {
    let j = 0; while (j < rows.length - 2 && rows[j + 1].z < z) j++;
    const A = rows[j], B = rows[j + 1], v = Math.max(0, Math.min(1, (z - A.z) / (B.z - A.z))), x0 = A.x0 + (B.x0 - A.x0) * v, x1 = A.x1 + (B.x1 - A.x1) * v;
    const u = (x - x0) / (x1 - x0) * (N - 1), i = Math.max(0, Math.min(N - 2, Math.floor(u))), f = Math.max(0, Math.min(1, u - i));
    const off = u < 0 || u > N - 1 || z < rows[0].z - 1 || z > rows[rows.length - 1].z + 1;
    return off ? gnd(x, z, 0) : (A.y[i] * (1 - f) + A.y[i + 1] * f) * (1 - v) + (B.y[i] * (1 - f) + B.y[i + 1] * f) * v;
  };
  for (let j = 0; j + 1 < rows.length; j++) {
    if (tick()) yield;
    const P = [rows[j], rows[j + 1]].map(r => r.y.map((y, i) => [r.x0 + (r.x1 - r.x0) * i / (N - 1), y + .12, r.z]));
    const C = (p, q) => [p[2], q];
    for (let i = 0; i + 1 < N; i++) quad(P[0][i], P[1][i], P[1][i + 1], P[0][i + 1], BED, C(P[0][i], 4.5), C(P[1][i], 4.5), C(P[1][i + 1], 4.5), C(P[0][i + 1], 4.5));
    // 가장자리 비탈: 땅까지 내려온다
    for (const [i, d] of [[0, -1], [N - 1, 1]]) {
      const e = k => { const p = P[k][i], g = gnd(p[0] + d * 3, p[2], 0) - .3; return [p[0] + d * 3, g, p[2]]; };
      quad(P[0][i], P[1][i], e(1), e(0), BED, C(P[0][i], 4.5), C(P[1][i], 4.5), C(P[1][i], 4.5), C(P[0][i], 4.5));
    }
  }
  // 노반 윗면 한 줄: 침목과 레일은 railways.js 노반 셰이더. 겹치는 목에서 면이 다투지 않게 줄마다 8 mm씩 높인다
  const lay = (pts, hw) => {
    lift += .008; let s = 0, p0 = null, r0 = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, [x, z] = pts[i];
      if (i) s += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
      const y = pad(x, z) + .34 + lift, w = typeof hw === 'number' ? hw : hw[i], p = [[x - nx * w, y, z - nz * w, w], [x + nx * w, y, z + nz * w, w]];
      if (p0) quad(p0[0], p0[1], p[1], p[0], BED, [r0, -p0[0][3]], [r0, p0[0][3]], [s, w], [s, -w]);
      p0 = p; r0 = s;
    }
  };
  for (const [n, gap, o, l, d, t, td, end] of YARD) for (let i = 0; i < n; i++) {
    if (tick()) yield;
    // 곧은 구간의 시작은 축에 수직으로 늘어선다
    const bx = o[0] + d[1] * gap * i, bz = o[1] - d[0] * gap * i, pts = [], m = Math.ceil(l / 14);
    for (let k = 0; k <= m; k++) pts.push([bx + d[0] * l * k / m, bz + d[1] * l * k / m]);
    if (!end) pts.reverse();
    const e = pts[pts.length - 1], sg = end ? 1 : -1, D = Math.hypot(t[0] - e[0], t[1] - e[1]) * .42;
    for (let k = 1; k <= 12; k++) {
      const f = k / 12, g = 1 - f, w = [g * g * g, 3 * g * g * f, 3 * g * f * f, f * f * f], p1 = [e[0] + d[0] * sg * D, e[1] + d[1] * sg * D], p2 = [t[0] - td[0] * D, t[1] - td[1] * D];
      pts.push([0, 1].map(q => w[0] * e[q] + w[1] * p1[q] + w[2] * p2[q] + w[3] * t[q]));
    }
    lay(pts, pts.map((_, i) => i <= m ? gap / 2 : 1.36));
  }
  for (const q of LEADS) for (const p of [q.flatMap((a, i) => { const b = q[i + 1]; return b ? [0, .2, .4, .6, .8].map(f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]) : [a]; })]) for (const s of [-2.1, 2.1]) lay(p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [q[0] + (b[1] - a[1]) / L * s, q[1] - (b[0] - a[0]) / L * s]; }), 1.5);
  // 유치선 위 전차선 문형 가선주: 묶음 폭을 가로지르는 보와 기둥
  for (const [n, gap, o, l, d] of YARD) for (let a = 12; a < l; a += 44) {
    if (tick()) yield;
    const at = b => [o[0] + d[0] * a + d[1] * gap * b, o[1] + d[1] * a - d[0] * gap * b], q0 = at(-.75), q1 = at(n - .25), y = pad((q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2), W = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]);
    for (const f of [0, 1 / 3, 2 / 3, 1]) { const b = Math.round((n - .5) * f) - .5, q = f === 0 ? q0 : f === 1 ? q1 : at(b); box(q[0], q[1], y - 1.5, y + 7.4, .13, .13, d[0], d[1], TRIM); }
    box((q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2, y + 6.75, y + 7.05, W / 2, .1, d[0], d[1], TRIM);
  }
}

// ctx: { quad, box, gnd, px, pz, R, tick } (tick: 이번 조각 시간이 다 됐으면 참)
export function* depots({ quad, box, gnd, px, pz, R, tick }) {
  for (const S of DEPOT_SHEDS) {
    const x = S.o[0] + S.u[0] * S.l / 2 - S.u[1] * S.w / 2, z = S.o[1] + S.u[1] * S.l / 2 + S.u[0] * S.w / 2;
    if (!near(x, z, px, pz, R)) continue;
    if (tick()) yield;
    shed(quad, gnd, S, near(x, z, px, pz, 600));
  }
  if (near(ROUND.x, ROUND.z, px, pz, R)) { if (tick()) yield; round(quad, box, gnd); }
  if (near(YARD_AT[0], YARD_AT[1], px, pz, R)) yield* yard(quad, gnd, box, tick);
}

// 골판 지붕(1), 태양광(2), 골판 벽(3), 창 띠(4), 골 문과 루버(5), 민무늬 콘크리트(6). 멀어 무늬가 한 화소보다 작아지면 평균색으로 풀린다
export const DEPOT_FINISH = `
void finishShed(inout vec3 base, inout vec3 emission) {
  float kind=floor(vR.y/1000.);
  vec2 p=vec2(vR.x,vR.y-kind*1000.-100.), px=max(fwidth(vR),vec2(.0005));
  float tone=fract(sin(dot(floor(p*vec2(.166,.09)),vec2(12.9898,78.233)))*43758.5453);
  if(kind<1.5){
    float rib=hallBand(hallSeam(p,vec2(.5,9.)).x,.055,px.x), lap=hallBand(hallSeam(p,vec2(6.,9.)).y,.03,px.y);
    float soil=fract(sin(floor(p.x*1.7)*91.7)*43758.5453)*smoothstep(2.,24.,p.y)*(1.-smoothstep(.2,1.2,px.x));
    base*=(.93+.13*tone)*(1.-.34*rib)*(1.-.3*lap)*(1.-.16*soil);
  }else if(kind<2.5){
    vec2 s=hallSeam(p,vec2(4.5,8.6)), c=hallSeam(p,vec2(1.125,2.15));
    float gap=max(hallBand(s.x,.2,px.x),hallBand(s.y,.16,px.y)), frame=max(hallBand(c.x,.022,px.x),hallBand(c.y,.022,px.y));
    base=mix(base*(.9+.2*tone),base*2.2+.05,max(gap*.7,frame*.4));
  }else if(kind<3.5){
    float rib=hallBand(hallSeam(p,vec2(.3)).x,.045,px.x), post=hallBand(hallSeam(p,vec2(6.)).x,.05,px.x);
    base*=(.95+.08*tone)*(1.-.26*rib)*(1.-.3*post)*(.80+.2*smoothstep(1.,4.,p.y));
  }else if(kind<4.5){
    float m=hallBand(hallSeam(p,vec2(1.5)).x,.05,px.x);
    base=mix(base*(.8+.5*tone),vec3(.42,.44,.45),m);
    emission+=(1.-m)*hallNight*step(.35,tone)*vec3(.30,.31,.29);
  }else if(kind<5.5){
    float slat=hallBand(hallSeam(p,vec2(1.,.22)).y,.04,px.y), leaf=hallBand(hallSeam(p,vec2(1.18,1.)).x,.02,px.x);
    base*=(1.-.42*slat)*(1.-.35*leaf);
  }else base*=.94+.1*tone;
}
`;
