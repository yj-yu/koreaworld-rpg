// 서울 밖 지방 선로를 달리는 열차(번들 밖, railways.js가 지방 선로를 만들 때 불러 씀). 선로 높이는 railways.js가 그린 그대로(지상은 다듬은 땅, 고가는 교대 사이 직선)
// 쓴다. 차 윗면 기준은 레일 윗면(노반 + 0.3 + 레일 0.17 m).
//   이어 달리기(run): 지방 일반 선로(standard gauge) 조각을 끝점이 같고 꺾임이 20도 안인 것끼리 이어 600 m 넘는 것만 쓴다. 터널 입구, 불러온 1.5 km 끝에서
//     run이 끝나므로 차량은 그 끝에서 한 량씩 나타나고 사라진다(터널에 들어가는 모양).
//   종류: run이 KTX 경부,호남 회랑(rail-corridors.js) 6 km 안에 나란하면 KTX 55 %, 무궁화 25 %, 화물 20 %, 다른 선로는 무궁화 55 %, 화물 45 %(추정).
//     KTX: 동력차 2 + 객차 6(약 156 m, 42 m/s), 무궁화: 디젤 기관차 + 객차 5(약 137 m, 28 m/s), 화물: 디젤 기관차 + 컨테이너 화차,시멘트 탱크 화차 10(약 160 m, 19 m/s).
//   간격: 한 번에 최대 3편, 한 편이 지나가면 15~45초 뒤 다음 편(게임 속 간격, 추정). 일반 모양, 상표,글자 없음.
//   가까운 차(NEAR_M 안)는 train-models.js의 정밀 모델로, 그 밖 LITE_M까지는 같은 설계의 가벼운 모델로 바꿔 그린다. 정밀 모델은 처음 나온 열차의 것만 일꾼 스레드에서 만들고, 다 되기 전에는 먼 모델이 보인다.
//   먼 모델은 그리기 1번: 차종 8가지를 한 기하에 넣고 인스턴스 종류(iKind)와 다른 차종 꼭짓점은 꼭짓점 셰이더가 한 점으로 접는다. 밤에는 객차 창,전조등이 빛난다.
//   정차(V23): run 옆(12 m 안, 나란) OSM 승강장 중 1.5 km 안에 regional_rail 역이 있는 것이 정거장(큰 역 동대구, 부산, 대전, 광주송정은 승강장이 어느
//     run에도 없으면 역 점을 250 m 안 run에 내린 선로 위 자리, 추정. 동대구는 타일 선로가 역 안에서 빠져 있어 railways.js bridgeStationGaps가 이은 추정 선로 위). KTX는 KTX역(종류 1, 2), 무궁화는 모든 역, 화물은 서지 않는다. 열차 가운데가 승강장 가운데에 오도록
//     0.8 m/s²로 줄여 서고(멈춤 자리 오차 0), 큰 역 2분, 다른 역 1분 선 뒤 0.5 m/s²로 떠난다(값은 추정). 정거장 가까이에서 들어오는 열차는 이미 줄이는 속도로 들어온다.
//     도착은 arrivals(최근 32개)와 onArrive(e)로 알린다: e = { t 열차 시계 s, x, z 승강장 가운데, k 역 종류, kind, dwell s }.
//   시각표(timetable/service.js): 게임 시계가 있으면 여객 열차는 코레일 시각표의 실제 열차가 온다. 종류, 방향, 달리는 선로, 서는 역, 서는 시간이 그 열차의 것이다.
//     위의 비율과 간격은 화물, 동해선 광역전철, 그리고 시각표나 선로 자료가 없는 곳에만 쓴다.
import { KTX_CORRIDORS, RAIL_STATIONS } from './rail-corridors.js';
import { uploadTransforms } from '../npc/instance-uploads.js';
import { createCrossings } from './level-crossings.js';
import { lifeWeekday, lunarLate } from '../lib/kr-holidays.js';
import { carData, carMaterial } from './train-models.js';
import { toGeometry, fineGraphics } from './rail-kit.js';
import { createService } from './timetable/service.js';
import { createBoards } from './timetable/departure-board.js';
import { createPlatformPeople } from './platform-people/index.js';
import { itxCars, itxName } from './timetable/stock.js';

const iba = (T, a, n) => { if (T.InstancedBufferAttribute) return new T.InstancedBufferAttribute(a, n); const b = new T.BufferAttribute(a, n); b.isInstancedBufferAttribute = true; b.meshPerAttribute = 1; return b; };
const { hypot, sin, cos, atan2, floor, min, max, round, PI } = Math;
// 상자(가운데 x, 바닥 y, 가운데 z, 크기, 색, 차종, 밤 발광 0~1)
function box(G, x, y, z, sx, sy, sz, col, part, e = 0) {
  const X = [x - sx / 2, x + sx / 2], Y = [y, y + sy], Z = [z - sz / 2, z + sz / 2], v = (i, j, k) => [X[i], Y[j], Z[k]];
  const quad = (a, b, c, d) => { G.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let k = 0; k < 6; k++) { G.c.push(...col); G.k.push(part); G.e.push(e); } };
  quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)); quad(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0));
  quad(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)); quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0));
  quad(v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0)); quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1));
}
// z축 8각 기둥(탱크): 가운데 높이 cy, z0~z1, 반지름 r
function tank(G, cy, z0, z1, r, col, part) {
  const n = 8, ring = z => Array.from({ length: n }, (_, i) => [r * sin((i + .5) / n * 2 * PI), cy + r * cos((i + .5) / n * 2 * PI), z]);
  const A = ring(z0), B = ring(z1), tri = (a, b, c) => { G.p.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { G.c.push(...col); G.k.push(part); G.e.push(0); } };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], B[i], B[j]); tri(A[i], B[j], A[j]); }
  for (let i = 1; i + 1 < n; i++) { tri(A[0], A[i + 1], A[i]); tri(B[0], B[i], B[i + 1]); }
}
const DK = [.05, .055, .06], GR = [.2, .21, .225], WH = [.8, .81, .82], NAVY = [.04, .085, .25], GL = [.03, .036, .042], LAMP = [1, .95, .8], WIN = [.05, .047, .042], LIT = 5;
// 2026-12-19 차체를 단면 잇기(loft)로: 아래로 살짝 오므린 옆면, 둥근 지붕(타원 4조각), 띠는 면마다 색칠하고 창,출입문은 옆면에 붙인 판(꼭짓점 8000개 안).
// 치수(추정 포함): KTX 동력차 22.7 x 2.81 x 4.1 m(코 6.5 m), KTX 객차 18.7 x 2.9 x 3.5, 무궁화 객차 23.5 x 3.18 x 3.95,
//   디젤 기관차 19.5 x 3.1 x 4.2, 광역전철 19.5 x 3.12 x 3.8(바닥 1.13). 높이는 레일 윗면 기준. 바퀴 지름 0.86 m.
const tri3 = (G, a, b, c, col, part, e = 0) => { G.p.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { G.c.push(...col); G.k.push(part); G.e.push(e); } };
// 단면(반시계, +z에서 봄): 아래 폭 hb, 옆 hw, 옆면 아래 y0, 지붕 시작 yr, 꼭대기 h, 옆면 가르는 높이 cuts
function profile(hw, y0, yr, h, cuts = []) {
  const R = [[hw - .1, y0], [hw, y0 + .3], ...cuts.filter(y => y > y0 + .3 && y < yr).sort((a, b) => a - b).map(y => [hw, y]), [hw, yr]];
  for (const t of [.45, .9, 1.25]) R.push([hw * cos(t) ** .7, yr + (h - yr) * sin(t)]);
  const L = R.map(([x, y]) => [-x, y]).reverse();
  return [...R, [0, h], ...L];
}
// 단면 고리를 z 자리마다 이음: ring(z) -> [[x, y], ...] (같은 개수), paint(x, y, z) -> [색, 발광]
function loft(G, part, zs, ring, paint, caps = [DK, DK]) {
  const R = zs.map(z => ring(z).map(([x, y]) => [x, y, z])), n = R[0].length;
  for (let i = 1; i < R.length; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n, A = R[i - 1], B = R[i], m = [(A[k][0] + A[j][0] + B[k][0] + B[j][0]) / 4, (A[k][1] + A[j][1] + B[k][1] + B[j][1]) / 4, (A[k][2] + B[k][2]) / 2];
    const [col, e] = paint(...m);
    tri3(G, A[k], A[j], B[j], col, part, e); tri3(G, A[k], B[j], B[k], col, part, e);
  }
  for (const [ri, flip, col] of [[0, true, caps[0]], [R.length - 1, false, caps[1]]]) {
    const Q = R[ri], c = Q.reduce((s, q) => [s[0] + q[0] / n, s[1] + q[1] / n, s[2] + q[2] / n], [0, 0, 0]);
    if (col) for (let k = 0; k < n; k++) { const j = (k + 1) % n; flip ? tri3(G, c, Q[j], Q[k], col, part) : tri3(G, c, Q[k], Q[j], col, part); }
  }
}
// 바깥(x 부호 s)을 보는 판: 옆면 x에서 y0~y1, z0~z1 (뒤집힌 삼각형은 감기 방향을 바꿈)
function plateX(G, s, x, y0, y1, z0, z1, col, part, e = 0) {
  const a = [x, y0, z0], b = [x, y0, z1], c = [x, y1, z1], d = [x, y1, z0];
  if (s > 0) { tri3(G, a, c, b, col, part, e); tri3(G, a, d, c, col, part, e); } else { tri3(G, a, b, c, col, part, e); tri3(G, a, c, d, col, part, e); }
}
// 바깥을 보는 6각 바퀴 판(가운데 x, y, z, 반지름 r)
function wheelX(G, s, x, y, z, r, col, part) {
  const P = Array.from({ length: 6 }, (_, i) => [x, y + r * sin(i * PI / 3), z + r * cos(i * PI / 3)]);
  for (let i = 1; i < 5; i++) s > 0 ? tri3(G, P[0], P[i], P[i + 1], col, part) : tri3(G, P[0], P[i + 1], P[i], col, part);
}
// 대차 2개(가운데 z ±b): 옆에서 보이는 것만 그림(밑은 그늘): 대차 틀 판, 2축 바퀴 판, 틀 사이 짙은 판
const bogies = (G, b, part, r = .43) => {
  for (const z of [-b, b]) for (const s of [-1, 1]) {
    plateX(G, s, s * .78, .1, .95, z - 1.9, z + 1.9, DK, part);
    for (const dz of [-1.25, 1.25]) wheelX(G, s, s * .9, r, z + dz, r, [.16, .16, .17], part);
    plateX(G, s, s * 1.0, .25, .62, z - 1.45, z + 1.45, GR, part);
  }
};
// 객차: 길이 L, 폭 W, 지붕 h, 몸통 색, 창 띠 색, 아래 띠
function coach(G, part, L, W, h, body, band, stripe) {
  const y0 = 1.0, yr = h - .5, w0 = 1.75, w1 = 2.55, n = Math.round((L - 2.2) / 1.9), pitch = (L - 2.2) / n, pil = .4, cuts = [1.32, 1.46, w0, w1], P = profile(W / 2, y0, yr, h, cuts);
  loft(G, part, [-L / 2, -L / 2 + 1.05, L / 2 - 1.05, L / 2], () => P, (x, y, z) => {
    if (y > yr) return [GR, 0];
    if (abs(z) > L / 2 - 1.05 && y < w1) return [GL, 0]; // 출입문
    if (y > w0 && y < w1) return [band, 0];
    if (y > 1.32 && y < 1.46) return [stripe, 0];
    return [body, 0];
  });
  // 창 칸(기둥 폭 pil만큼 띠 색이 남음)
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = -L / 2 + 1.1 + i * pitch; plateX(G, s, s * (W / 2 + .006), w0 + .06, w1 - .06, a + pil / 2, a + pitch - pil / 2, WIN, part, LIT); }
  for (const z of [-(L / 2 + .05), L / 2 + .05]) box(G, 0, 1.0, z, 1.4, 2.3, .3, DK, part);
  bogies(G, L / 2 - 3.2, part);
}
const abs = Math.abs;
// 0 KTX 동력차: 몸통 16 m + 코 6.5 m(폭,높이를 줄여 낮고 둥근 끝), 운전석 유리, 전조등, 지붕 집전기
function ktxPower(G) {
  const p = 0, L = 22, nose = 6.5, W = 2.81, h = 4.05, y0 = .95, yr = 3.45, body = WH, band = NAVY, zb = L / 2 - nose;
  const P = profile(W / 2, y0, yr, h, [1.2, 1.38, 2.0, 2.6]);
  const zs = [-L / 2, -L / 2 + 1.2, -7.2, -5.6, zb - 2, zb]; for (let i = 1; i <= 5; i++) zs.push(zb + nose * (1 - (1 - i / 5) ** 1.15));
  const sc = z => { const t = max(0, (z - zb) / nose); return [1 - .5 * t ** 2.2, 1 - .72 * t ** 1.5]; };
  loft(G, p, zs, z => { const [sx, sy] = sc(z); return P.map(([x, y]) => [x * sx, y0 + (y - y0) * sy]); }, (x, y, z) => {
    const t = max(0, (z - zb) / nose), [, sy] = sc(z), yl = y0 + (y - y0) / sy; // 원래 높이로 되돌려 띠를 고른다
    if (t > .12 && t < .55 && yl > 2.45 && yl < 3.6) return [GL, 0];
    if (t > .9 && yl > 1.1 && yl < 1.5) return [LAMP, 1];
    if (yl > yr && t < .1) return [GR, 0];
    if (t < .05 && z > -7.4 && z < -5.4 && yl > 2.0 && yl < 2.6) return [GL, 0];
    if (yl > 1.2 && yl < 1.38) return [band, 0];
    if (t < .12 && yl > 2.0 && yl < 2.6 && z < zb - .5) return [band, 0];
    return [body, 0];
  }, [DK, body]);
  box(G, 0, h, -2.5, .5, .25, .8, GR, p); beam(G, [0, h + .25, -2.5], [0, h + .9, -1.3], .06, GR, p); beam(G, [0, h + .9, -1.3], [0, h + .95, -.2], .05, GR, p);
  bogies(G, 6.5, p, .46);
}
// 굵기 t인 네모 막대(a에서 b)
function beam(G, a, b, t, col, part) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(d[0], d[1], d[2]) || 1, u = d.map(v => v / l);
  const up = abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = [u[1] * up[2] - u[2] * up[1], u[2] * up[0] - u[0] * up[2], u[0] * up[1] - u[1] * up[0]], sl = hypot(...s);
  const S = s.map(v => v / sl * t / 2), V = [u[1] * S[2] - u[2] * S[1], u[2] * S[0] - u[0] * S[2], u[0] * S[1] - u[1] * S[0]].map(v => v / (t / 2) * t / 2);
  const C = (q, i, j) => [q[0] + i * S[0] + j * V[0], q[1] + i * S[1] + j * V[1], q[2] + i * S[2] + j * V[2]];
  const sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let k = 0; k < 4; k++) { const [i, j] = sq[k], [i2, j2] = sq[(k + 1) % 4]; tri3(G, C(a, i, j), C(a, i2, j2), C(b, i2, j2), col, part); tri3(G, C(a, i, j), C(b, i2, j2), C(b, i, j), col, part); }
}
// 2 디젤 기관차: 양쪽 운전실, 앞 노란 띠, 지붕 기관 덮개, 전조등, 옆 환기창
function loco(G) {
  const p = 2, L = 19.5, W = 3.1, h = 4.1, y0 = 1.05, yr = 3.75, body = [.045, .08, .19], yel = [.85, .6, .05];
  const P = profile(W / 2, y0, yr, h, [1.4, 1.62, 2.1, 2.85]);
  loft(G, p, [-L / 2, -L / 2 + 1.0, -L / 2 + 2.9, -5, 5, L / 2 - 2.9, L / 2 - 1.0, L / 2], () => P, (x, y, z) => {
    if (y > yr) return [[.16, .17, .19], 0];
    if (abs(z) > L / 2 - 2.9 && abs(z) < L / 2 - 1.0 && y > 2.1 && y < 2.85) return [GL, 0];
    if (abs(z) < 5 && y > 2.1 && y < 2.85) return [[.08, .1, .14], 0];
    if (y > 1.4 && y < 1.62) return [yel, 0];
    return [body, 0];
  }, [body, body]);
  for (const z of [-(L / 2 + .01), L / 2 + .01]) { const sg = Math.sign(z); box(G, 0, 2.45, z, 2.4, .75, .04, GL, p); box(G, 0, 1.3, z, 3.0, .35, .04, yel, p); for (const x of [-.85, .85]) box(G, x, 1.85, z + sg * .02, .3, .2, .06, LAMP, p, sg > 0 ? 1 : 0); box(G, 0, .6, z - sg * .3, 2.9, .45, .6, DK, p); }
  box(G, 0, h - .05, 0, 2.0, .3, 9, [.16, .17, .19], p);
  bogies(G, 6.2, p, .5);
}
// 4 컨테이너 화차(14 m): 낮은 골격 + 40피트 컨테이너(흰색, 인스턴스 색이 칠함)
function wagonBox(G) {
  const p = 4; box(G, 0, .9, 0, 2.6, .3, 13.6, DK, p); box(G, 0, 1.2, 0, 2.44, 2.6, 12.2, [.95, .95, .95], p);
  for (const s of [-1, 1]) for (let i = 0; i <= 10; i++) { const z = -5.9 + i * 1.18; plateX(G, s, s * 1.226, 1.25, 3.75, z - .05, z + .05, [.72, .72, .72], p); }
  bogies(G, 4.6, p);
}
// 5 시멘트 탱크 화차(14 m): 골격 + 회색 8각 탱크 + 위 투입구
function wagonTank(G) {
  const p = 5; box(G, 0, .9, 0, 2.6, .3, 13.6, DK, p); tank(G, 2.55, -6, 6, 1.35, [.62, .63, .62], p);
  for (const z of [-3, 0, 3]) box(G, 0, 3.85, z, .7, .2, .7, [.45, .46, .46], p);
  bogies(G, 4.6, p);
}
// 6 광역전철 전동차(19.5 m, 스테인리스): 한쪽 4개 출입문(1.3 m), 문 사이 창, 노선색 띠(지상 광역전철은 동해선뿐, 노선 안내색 #0054a6), 양 끝 운전창(앞뒤 같은 차를 뒤집어 씀)
function emu(G) {
  const p = 6, L = 19.5, W = 3.12, h = 3.8, y0 = 1.0, yr = 3.35, body = [.66, .67, .685], blue = [0, .089, .371], w0 = 1.95, w1 = 2.75;
  const P = profile(W / 2, y0, yr, h, [1.3, 1.45, w0, w1, 3.0]), doors = Array.from({ length: 4 }, (_, i) => -L / 2 + 2.3 + i * (L - 4.6) / 3);
  loft(G, p, [-L / 2, -L / 2 + .9, L / 2 - .9, L / 2], () => P, (x, y, z) => {
    if (y > yr) return [GR, 0];
    if (abs(z) > L / 2 - .9) return [y > w0 && y < w1 ? GL : body, 0];
    if (y > 1.3 && y < 1.45) return [blue, 0];
    return [body, 0];
  }, [body, body]);
  // 옆판: 출입문(회색 판 + 문 창), 문 사이 창 2칸, 끝 창
  const xs = W / 2 + .006, win = (s, z0, z1) => plateX(G, s, s * xs, w0 + .05, w1 - .05, z0, z1, WIN, p, LIT);
  for (const s of [-1, 1]) {
    for (const d of doors) { plateX(G, s, s * xs, y0 + .1, 3.0, d - .65, d + .65, [.62, .63, .64], p); plateX(G, s, s * (xs + .004), w0, w1, d - .6, d - .05, GL, p); plateX(G, s, s * (xs + .004), w0, w1, d + .05, d + .6, GL, p); }
    for (let i = 0; i < 3; i++) { const a = doors[i] + .85, b = doors[i + 1] - .85, m = (a + b) / 2; win(s, a, m - .15); win(s, m + .15, b); }
    win(s, -L / 2 + 1.05, doors[0] - .8); win(s, doors[3] + .8, L / 2 - 1.05);
  }
  for (const z of [-(L / 2 + .01), L / 2 + .01]) { const sg = Math.sign(z); box(G, 0, 2.15, z, 2.5, .85, .04, GL, p); box(G, 0, 1.3, z, 2.9, .2, .04, blue, p); for (const x of [-1.0, 1.0]) box(G, x, 1.7, z + sg * .01, .25, .14, .04, LAMP, p, sg > 0 ? 1 : 0); }
  box(G, 0, h - .02, 4.5, .6, .2, 1.2, GR, p); beam(G, [0, h + .18, 4.5], [0, h + .7, 5.2], .05, GR, p); beam(G, [0, h + .7, 5.2], [0, h + .72, 5.9], .05, GR, p);
  bogies(G, L / 2 - 3.2, p);
}
const CARS = [ktxPower, (G) => coach(G, 1, 18.7, 2.9, 3.5, WH, NAVY, NAVY), loco, (G) => coach(G, 3, 23.5, 3.18, 3.95, [.7, .67, .57], [.27, .25, .21], [.32, .035, .03]), wagonBox, wagonTank, emu,
  // 7 ITX 전동차(먼 모델은 앞뒤와 가운데가 같은 모양)
  (G) => coach(G, 7, 23.5, 3.1, 3.75, [.74, .75, .76], [.03, .033, .04], [.36, .03, .035])];
// 정밀 모델 이름: 열차 종류, 차종, 열차 안 자리로 고른다(맨 앞과 맨 뒤 KTX 객차는 제 대차를 가짐)
// NEAR_M부터 LITE_M까지는 같은 설계에서 큰 덩어리, 창, 띠만 남긴 모델(이름 뒤 ':lite', 삼각형 약 1/5), 그 밖은 차 높이가 화면에서 몇 픽셀뿐이라 가장 가벼운 한 덩어리
// FINE_M 안의 차는 화질이 보통 이상이면 디테일한 버전으로 그린다(한 편성에서 서너 량)
export const FINE_M = 45, NEAR_M = 160, NEAR_LOW_M = 70, LITE_M = 900, LITE_LOW_M = 400;
const nearName = (part, i, n, flip, accent) => part === 7 ? itxName(i, n, accent) : part === 0 ? (flip ? 'ktxTail' : 'ktxHead') : part === 1 ? (i === 1 ? 'ktxFirst' : i === n - 2 ? 'ktxLast' : 'ktxCoach') : part === 2 ? 'loco' : part === 3 ? (i === n - 1 ? 'mugunghwaTail' : 'mugunghwa') : part === 4 ? 'container' : part === 5 ? 'tank' : flip ? 'emuTail' : i ? 'emuMid' : 'emuHead';
const LEN = [22, 18.7, 19.5, 23.5, 14, 14, 19.5, 23.5], GAP = .8;
const SPEC = { ktx: { v: 42, cars: [0, 1, 1, 1, 1, 1, 1, -1] }, mugunghwa: { v: 28, cars: [2, 3, 3, 3, 3, 3] }, freight: { v: 19, cars: [2, 4, 4, 5, 4, 4, 5, 5, 4, 4, 5] },
  itx: { v: 38, a: .6, cars: itxCars() },
  // 광역전철 6량(뒤 차는 ~6 = -7로 뒤집음), 최고 25 m/s(90 km/h, 추정), 기동가속도 3.0 km/h/s(기존 전동차 규격, 한국철도학회 JAKO201504641501078)
  emu: { v: 25, a: 3 / 3.6, cars: [6, 6, 6, 6, 6, ~6] } };
// 광역전철은 역마다 EMU_DWELL초 선다(추정: 출퇴근 아닌 때 승하차 20~30초)
export const EMU_DWELL = 30;
// 컨테이너 색: 파랑, 녹슨 빨강, 회색, 초록, 주황, 흰색
const BOX = [[.12, .25, .5], [.45, .12, .08], [.4, .42, .44], [.12, .32, .17], [.7, .3, .1], [.85, .85, .85]];
// murmur3 마무리 섞기
const H = (a, b) => { let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca77) ^ 0x2545f491) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 8) / 16777216; };

// 여객 열차 운행 시간(게임 시각 h): 5:00 ~ 0:50, h가 없으면(노드 검사) 늘 운행
export const PASSENGER_HOURS = [5, 24 + 50 / 60];
// 설날, 추석 당일과 다음날 밤에는 광역 전동차만 새벽 2시 무렵까지 더 다님(코레일 2025 설: 수도권 전철 일부 노선 다음날 02:00까지 34회 증회, 위키트리 2025-01)
export const EMU_LATE_H = 26;
export const emuLate = (h, t) => { if (!Number.isFinite(h)) return false; const x = h < 3 ? h + 24 : h; return x >= PASSENGER_HOURS[1] && x < EMU_LATE_H && lunarLate(t); };
export const passengerOpen = h => { if (!Number.isFinite(h)) return true; const x = h < 3 ? h + 24 : h; return x >= PASSENGER_HOURS[0] && x < PASSENGER_HOURS[1]; };

// 조각들(각 [[x, z, y], ...])을 이어 달리기로: 끝점(0.1 m)이 같고 꺾임 20도 안인 다음 조각 중 가장 곧은 것
export const DECEL = .8, ACCEL = .5, DWELL = [60, 60, 120];
// v, v - a dt, v - 2a dt, ... 로 줄이며 tick마다 v dt씩 가서 거리 d에 딱 서는 가장 큰 v: v² + a dt v = 2 a d
const brakeV = (d, dt) => { const h = DECEL * dt / 2; return Math.sqrt(2 * DECEL * max(0, d) + h * h) - h; };
// run마다 정거장 [{ s run 위 거리, k 역 종류, x, z, len 승강장 길이 }], s 순
export function findStops(runs, plats = [], stations = RAIL_STATIONS) {
  const near = (x, z, R) => { let best = null, bd = R; for (const st of stations) { const d = hypot(st[0] - x, st[1] - z); if (d < bd) { bd = d; best = st; } } return best; };
  const proj = (r, x, z) => { let bd = Infinity, bs = 0, bi = 0, bx = 0, bz = 0; for (let i = 0; i + 1 < r.pts.length; i++) { const a = r.pts[i], b = r.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), d = hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < bd) { bd = d; bs = r.D[i] + t * (r.D[i + 1] - r.D[i]); bi = i; bx = a[0] + dx * t; bz = a[1] + dz * t; } } return [bd, bs, bi, bx, bz]; };
  const C = runs.map(() => []), hasPlat = new Set();
  runs.forEach((r, ri) => {
    const c = C[ri];
    for (const [x, z, ux, uz, len] of plats) {
      if (len < 40) continue; const [d, sP, i] = proj(r, x, z); if (d > 12) continue;
      const a = r.pts[i], b = r.pts[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; if (Math.abs(((b[0] - a[0]) * ux + (b[1] - a[1]) * uz) / l) < .9) continue;
      const st = near(x, z, 1500); if (st) { c.push({ s: sP, k: st[2], x, z, len, st }); hasPlat.add(st); }
    }
  });
  // 승강장이 어느 run에도 없는 큰 역만 역 점으로(추정)
  runs.forEach((r, ri) => {
    const c = C[ri];
    for (const st of stations) if (st[2] === 2 && !hasPlat.has(st)) { const [d, sP, , qx, qz] = proj(r, st[0], st[1]); if (d < 250) { c.push({ s: sP, k: 2, x: qx, z: qz, len: 0, st, est: 1 }); } }
    // 한 역에는 run마다 한 자리(가장 긴 승강장)
    const by = new Map(); for (const q of c) { const o = by.get(q.st); if (!o || q.len > o.len) by.set(q.st, q); }
    r.stops = [...by.values()].map(q => ({ s: q.s, k: q.k, x: q.x, z: q.z, len: q.len, est: q.est || 0 })).sort((a, b) => a.s - b.s);
  });
  return runs;
}
// 고속선: KTX 회랑 run 가운데 가장 급한 곡선 반경이 HS_R m 이상(고속철도 설계 최소 곡선반경 7,000 m; 기존선 경부선은 천안 근처 466~3,520 m)이면
//   고속선으로 본다. 고속선에는 KTX만 다니고(무궁화, 화물은 기존선) 최고 300 km/h(HS_V m/s, KTX 영업 최고 속도). 기존선 KTX는 그대로 42 m/s.
//   반경은 400 m 현 둘의 방향 차(200 m 간격)로 잰다.
export const HS_R = 7000, HS_V = 83;
// 눈, 강풍 서행: 코레일은 폭설과 강풍 구간 고속선 KTX를 시속 170~230 km로 줄인다(2023-01 한파 폭설 보도). 눈이 오면 230(HS_SNOW), 눈이 오면서
//   쌓였거나(snowCover 1, 약 3 cm 넘게) 강풍(실황 또는 평년 풍속 14 m/s, 배와 같은 기준)이면 170(HS_HARD). 기준은 추정(공개 기준 없음).
export const HS_SNOW = 230 / 3.6, HS_HARD = 170 / 3.6;
// 폭염 레일 온도: 코레일 고속열차 운전취급세칙 레일 55~60도 230 km/h, 60~64도 70 km/h, 64도 넘으면 고속열차 운행 중지(서울신문 2018-07-23).
//   레일 온도 = 기온 + 해 받은 몫 x RAIL_SUN(추정: 국내 연구의 평균 최고 레일 온도 55.4도(세계일보 2026-11-30)와 연 최고기온 35도 안팎의 차).
//   해 몫은 14시에 1, 10시와 18시에 0인 삼각형, 구름(cloudO 0..0.75)만큼 줄고 비, 눈, 안개면 0. 기온은 실황이나 평년 날씨의 게임 시각 값.
export const RAIL_SUN = 20, RAIL_HEAT = [[64, 0], [60, 70 / 3.6], [55, 230 / 3.6]];
export function railC(W, h) {
  const T = W?.liveData?.tempC; if (!W || !(W.liveOn || W.climOn) || !Number.isFinite(T)) return null;
  const sun = Number.isFinite(h) && /^(clear|wind)$/.test(W.mode) ? Math.max(0, 1 - Math.abs(h - 14) / 4) * (1 - (W.cloudO || 0)) : 0;
  return T + RAIL_SUN * sun;
}
export function hsWx(W = globalThis.__game?.weather, h = globalThis.__game?.clockH?.() ?? globalThis.__game?.hour) {
  if (!W) return HS_V;
  const wind = (W.liveOn || W.climOn) && W.liveData?.windSpeedMs >= 14 || W.mode === 'wind', snow = W.mode === 'snow';
  const v = snow && ((W.snowCover ?? 0) >= 1 || wind) || wind ? HS_HARD : snow ? HS_SNOW : HS_V, rc = railC(W, +h % 24), hot = rc == null ? null : RAIL_HEAT.find(([c]) => rc >= c);
  return hot ? Math.min(v, hot[1]) : v;
}
export function minRadius(pts, D, L, W = 400, st = 200) {
  const at = s => { let i = 1; while (i < pts.length - 1 && D[i] < s) i++; const f = (s - D[i - 1]) / ((D[i] - D[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; };
  let best = Infinity;
  for (let s = W; s + W <= L; s += st) {
    const a = at(s - W), b = at(s), c = at(s + W); let d = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]));
    if (d > Math.PI) d = 2 * Math.PI - d; best = Math.min(best, W / Math.max(1e-6, d));
  }
  return best;
}
// 곡선 속도 제한: 철도의 건설기준에 관한 규정 곡선반경 R >= 11.8 V^2 / (C + Cd)에 최대 캔트 C 160 mm, 부족 캔트 Cd 100 mm를 넣으면
//   V <= 4.69 sqrt(R) km/h (CURVE_K, 추정: 선로마다 실제 캔트 자료 없음). 반경 466 m 경부선 곡선은 101 km/h라 KTX(151)가 줄인다.
//   curveLimits: run을 따라 CURVE_STEP m마다 m/s 제한(앞뒤 400 m 현으로 잰 반경). 열차는 앞을 보고 DECEL로 미리 줄인다.
export const CURVE_K = 4.69, CURVE_STEP = 100;
export function curveLimits(pts, D, L, W = 400) {
  const at = s => { s = Math.max(0, Math.min(L, s)); let i = 1; while (i < pts.length - 1 && D[i] < s) i++; const f = (s - D[i - 1]) / ((D[i] - D[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; };
  const n = Math.floor(L / CURVE_STEP) + 1, out = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const s0 = k * CURVE_STEP, a = at(s0 - W), b = at(s0), c = at(s0 + W), l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    if (l1 < 50 || l2 < 50) { out[k] = 1e3; continue; }
    let d = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0])); if (d > Math.PI) d = 2 * Math.PI - d;
    out[k] = CURVE_K * Math.sqrt((l1 + l2) / 2 / Math.max(1e-6, d)) / 3.6;
  }
  return out;
}
const curveV = t => {
  const A = t.r.vl; if (!A) return Infinity; let m = Infinity; const look = t.v * t.v / (2 * DECEL) + CURVE_STEP;
  for (let d = 0; d <= look; d += CURVE_STEP / 10) { const s = t.u + d; if (s > t.r.L) break; const l = A[Math.min(A.length - 1, Math.floor((t.dir > 0 ? s : t.r.L - s) / CURVE_STEP))]; m = Math.min(m, Math.sqrt(l * l + 2 * DECEL * d)); }
  return m;
};
// 열차 수: run(선로 한 가닥)마다 한 시간에 지나가는 열차(양방향 합, 추정). 고속선 6(경부고속선 평택~오송 2017 하루 176회, 편도 기준 선로용량
//   190회: 하루 18시간에 편도 약 10회를 여러 고속선의 평균으로 줄임), KTX 회랑 기존선 4.5(여객과 화물), 그 밖 2(영동선 같은 지선). 예전엔 15~45초마다
//   아무 run에서나 나와 3 km 안에 늘 3편 가까이 있었다. 출발 간격 = 1 / (run 비율 합), 고를 run도 그 비율로.
//   광역전철역(정거장 종류 0)이 있는 run은 metro 6(동해선 광역전철 15~30분 간격, 열차 모양은 무궁화로 대신).
// 시각표가 맡는 곳의 화물: 여객 자리를 비운 뒤에도 갈라진 선로마다 뽑혀 한 시간에 14대까지 나왔다. 이 몫만 내보내 한 역에 한 시간 두세 대로 둔다(추정, 화물 시각표는 공개되지 않는다)
export const FREIGHT_K = .2;
export const TRAINS_H = { hs: 6, ktx: 4.5, metro: 6, line: 2 };
export const rateOf = r => (r.hs ? TRAINS_H.hs : r.ktx ? TRAINS_H.ktx : r.stops?.some(q => q.k === 0) ? TRAINS_H.metro : TRAINS_H.line) / 3600;
// 광역전철 출퇴근 증편: 동해선 광역전철은 출퇴근 15분, 평시 25분 간격(경향신문 2021-12-28 개통 보도)이라 출퇴근 시간 열차가 평시의 25/15배.
//   metro 6회/시를 하루 평균으로 두고, 평일 METRO_RUSH 시각(아침 7~9시, 저녁 18~20시)에는 METRO_PEAK배, 나머지와 쉬는 날은 METRO_OFF배
//   (1.45 / 0.87 = 1.67, 운행 19시간 중 4시간이 러시라 평균 0.99). 시각은 게임 시계, 요일은 __game.weekday 또는 한국 달력(추정)
export const METRO_PEAK = 1.45, METRO_OFF = 0.87, METRO_RUSH = [[7, 9], [18, 20]];
export const isMetroRun = r => !r.hs && !r.ktx && !!r.stops?.some(q => q.k === 0);
export function metroK(h, wd) {
  if (!Number.isFinite(h)) return 1;
  if (wd === 0 || wd === 6) return METRO_OFF;
  return METRO_RUSH.some(([a, b]) => h >= a && h < b) ? METRO_PEAK : METRO_OFF;
}
// KTX 주말 증편: 경주역(경부고속선) 하루 주중 94회, 주말 111회(KPI뉴스 2026-08, 코레일 시간표는 금~일이 주말) -> 금요일과 쉬는 날
//   고속선 run KTX_WE배, KTX 회랑 기존선은 KTX 몫(.55)만큼만 1 + .55 x .18. 하루 평균은 주중 기준(추정)
export const KTX_WE = 1.18;
export function ktxK(r, wd) { if (!(r.hs || r.ktx) || !(wd === 5 || wd === 6 || wd === 0)) return 1; return r.hs ? KTX_WE : 1 + .55 * (KTX_WE - 1); }
const dayNow = () => { const g = globalThis.__game, h = +(g?.clockH?.() ?? g?.hour), wd = Number.isInteger(g?.weekday) ? g.weekday : lifeWeekday(); return { mk: metroK(h % 24, wd), wd }; };
export const rateNow = (r, d) => rateOf(r) * (isMetroRun(r) ? d.mk : ktxK(r, d.wd));
export function buildRuns(segs, minLen = 600) {
  const key = p => round(p[0] * 10) + ',' + round(p[1] * 10), E = new Map(), used = new Uint8Array(segs.length), runs = [];
  segs.forEach((s, i) => { if (s.length < 2) { used[i] = 1; return; } for (const end of [0, 1]) { const k = key(end ? s[s.length - 1] : s[0]); (E.get(k) || E.set(k, []).get(k)).push([i, end]); } });
  const dir = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  const grow = pts => {
    for (;;) {
      const n = pts.length, d = dir(pts[n - 2], pts[n - 1]); let best = null, bc = .94;
      for (const [j, end] of E.get(key(pts[n - 1])) || []) {
        if (used[j]) continue; const s = segs[j], q = end ? [s[s.length - 1], s[s.length - 2]] : [s[0], s[1]], e = dir(q[0], q[1]), c = d[0] * e[0] + d[1] * e[1];
        if (c > bc) { bc = c; best = [j, end]; }
      }
      if (!best) return; used[best[0]] = 1; const s = segs[best[0]], add = best[1] ? s.slice().reverse() : s;
      for (let i = 1; i < add.length; i++) pts.push(add[i]);
    }
  };
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue; used[i] = 1;
    const pts = segs[i].slice(); grow(pts); pts.reverse(); grow(pts);
    const D = new Float64Array(pts.length); for (let k = 1; k < pts.length; k++) D[k] = D[k - 1] + hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    const L = D[pts.length - 1]; if (L < minLen) continue;
    // KTX 회랑: 중간점이 회랑 꺾은선 6 km 안이고 처음,끝을 잇는 방향이 그 구간과 나란(|cos| > .7)
    const m = pts[pts.length >> 1], [ux, uz] = dir(pts[0], pts[pts.length - 1]); let ktx = false;
    for (const [, P] of KTX_CORRIDORS) for (let k = 0; k + 3 < P.length && !ktx; k += 2) {
      const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = max(0, min(1, ((m[0] - ax) * dx + (m[1] - az) * dz) / l2));
      if (hypot(m[0] - ax - dx * t, m[1] - az - dz * t) < 6000 && Math.abs(ux * dx + uz * dz) / Math.sqrt(l2) > .7) ktx = true;
    }
    runs.push({ pts, D, L, ktx, hs: ktx && L >= 1500 && minRadius(pts, D, L) >= HS_R, vl: curveLimits(pts, D, L) });
  }
  return runs;
}

// 시각표 역 자리 [[run, 설 자리들], ...]: 역 점 목록으로 findStops를 다시 돌린다(run의 stops는 그대로 둔다)
export const sitesOf = plats => (runs, stations) => { const R = findStops(runs.map(r => ({ pts: r.pts, D: r.D, L: r.L })), plats, stations); return runs.map((r, i) => [r, R[i].stops]); };

// 차량 제작과 운행을 분리한다. 형상과 조명만 읽을 때는 시각표나 승강장을 열지 않는다.
export function createTrainModel(THREE) {
  const G = { p: [], c: [], k: [], e: [] }, ends = [0];
  for (const f of CARS) { f(G); ends.push(G.k.length); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(G.k, 1)); geo.setAttribute('aE', new THREE.Float32BufferAttribute(G.e, 1));
  geo.computeVertexNormals();
  const CAP = 36, kindA = iba(THREE, new Float32Array(CAP), 1); geo.setAttribute('iKind', kindA);
  const uNight = { value: 0, gain: 1.8 }, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .15 });
  mat.userData.railLight = uNight;
  mat.onBeforeCompile = s => {
    s.uniforms.uNight = uNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart;\nattribute float iKind;\nattribute float aE;\nvarying float vE;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = aE;\nif (abs(aPart - iKind) > .5) transformed = vec3(0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;\nvarying float vE;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vE * uNight * ' + uNight.gain + ';');
  };
  mat.customProgramCacheKey = () => 'trains-part';
  const mesh = new THREE.InstancedMesh(geo, mat, CAP);
  mesh.name = 'regional-trains'; mesh.count = 0; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = iba(THREE, new Float32Array(CAP * 3).fill(1), 3);
  // Every kind outside the active interval collapses to a point in the
  // WebGL vertex shader. Keep the rows (and all detailed children) intact.
  let clipped = false;
  mesh.onBeforeRender = (renderer, world, camera, geometry, material) => {
    if (!renderer.isWebGLRenderer || material !== mat || mat.wireframe) return;
    let first = CARS.length, end = 0;
    for (let i = 0; i < mesh.count; i++) {
      const k = kindA.array[i];
      if (k < 0) continue; // a separate detailed car already covers this slot
      first = min(first, k); end = max(end, k + 1);
    }
    geo.setDrawRange(ends[first], end ? ends[end] - ends[first] : 0);
    clipped = true;
  };
  mesh.onAfterRender = () => {
    if (clipped) { geo.setDrawRange(0, Infinity); clipped = false; }
  };
  return { mesh, geo, mat, CAP, kindA, uNight };
}

export function createTrains({ THREE, scene, service = null }) {
  const { mesh, geo, mat, CAP, kindA, uNight } = createTrainModel(THREE);
  scene.add(mesh);
  // 정밀 모델: 이름마다 인스턴스 메시 하나(mesh의 자식). fine(name)은 다 만들어졌으면 메시, 아니면 null
  const nearMat = carMaterial(THREE, uNight), near = new Map(); let maker = null;
  const ready = (name, d) => { if (dead) return null; const m = new THREE.InstancedMesh(toGeometry(THREE, d), nearMat, CAP); m.name = 'regional-trains-' + name; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = iba(THREE, new Float32Array(CAP * 3).fill(1), 3); mesh.add(m); near.set(name, m); return m; };
  const fine = name => {
    if (near.has(name)) return near.get(name); near.set(name, null);
    if (typeof Worker !== 'function') { const [car, level] = name.split(':'); return ready(name, carData(car, level)); }
    if (!maker) try { maker = new Worker(new URL('./train-worker.js', import.meta.url), { type: 'module' }); maker.onmessage = e => ready(e.data.name, e.data.d); maker.onerror = () => { maker.terminate(); maker = { postMessage() {}, terminate() {} }; }; } catch { maker = { postMessage() {}, terminate() {} }; }
    maker.postMessage(name); return null;
  };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), ONE = new THREE.Vector3(1, 1, 1);
  let plats = [], arrivals = [], runs = [], trains = [], px = NaN, pz = NaN, nextT = 0, now = 0, nSp = 0, raf = 0, last = 0, dead = false;
  // Optional rolling stock owns its own routes and graphics. Only the
  // level crossing arms share both lists. Ignore late tile loads.
  let local=null, allRuns=[], revision=0;
  function attach(ready) {
    const current=++revision;
    local?.hide();local=null;allRuns=runs;
    ready?.then(rebuild=>{
      if(dead || current!==revision || !rebuild)return;
      local=rebuild(buildRuns,px,pz);
      if(local?.runs.length){allRuns=runs.concat(local.runs);kick();}
    });
  }
  const TT = service || createService({ sitesOf: (r, st) => sitesOf(plats)(r, st), platforms: () => plats }), BD = createBoards({ THREE, scene, service: TT }), PP = createPlatformPeople({ service: TT }); // 승강장 출발 안내판과 사람들
  const CX = createCrossings({ THREE, scene }); // 건널목 차단기, 경보등(level-crossings.js)
  const stats = { arrivals: 0, stops: 0, runs: 0, ktxRuns: 0, hsRuns: 0, spawned: { ktx: 0, mugunghwa: 0, freight: 0, emu: 0, itx: 0 }, timetable: 0, active: 0, cars: 0 };
  // run 위 거리 s의 점 [x, y(레일 윗면), z]
  const at = (r, s) => {
    const D = r.D, n = D.length; s = max(0, min(r.L, s)); let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (D[m] <= s) lo = m; else hi = m; }
    const a = r.pts[lo], b = r.pts[hi], f = (s - D[lo]) / ((D[hi] - D[lo]) || 1);
    return [a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f + .47, a[1] + (b[1] - a[1]) * f];
  };
  const spawn = () => {
    // 여객 열차(KTX, 무궁화)는 운행 시간에만: 첫차 5시, 막차가 닿는 0:50 무렵까지(코레일 일반적 운행, 추정). 그 사이에는 화물만 다니고,
    // 여객 차례였던 출발 자리는 비워 둠(null: 다음 출발 간격은 그대로)
    const g = globalThis.__game, h = g?.clockH?.() ?? g?.hour;
    const C = runs.filter(r => r.L >= 600 && !trains.some(t => t.r === r)); if (!C.length) return false;
    const dn = dayNow(), rn = r => rateNow(r, dn);
    let w = H(++nSp, round(now * 10)) * C.reduce((t, r) => t + rn(r), 0), r = C[0];
    for (const c of C) { w -= rn(c); if (w <= 0) { r = c; break; } }
    const a = r.pts[0], b = r.pts[r.pts.length - 1], dir = hypot(a[0] - px, a[1] - pz) >= hypot(b[0] - px, b[1] - pz) ? 1 : -1;
    const u = H(nSp, 7), kind = r.hs ? 'ktx' : r.ktx ? (u < .55 ? 'ktx' : u < .8 ? 'mugunghwa' : 'freight') : isMetroRun(r) ? (u < .6 ? 'emu' : u < .85 ? 'mugunghwa' : 'freight') : u < .55 ? 'mugunghwa' : 'freight';
    if (kind !== 'freight' && !passengerOpen(h) && !(kind === 'emu' && emuLate(h))) return null;
    if (kind !== 'freight' && kind !== 'emu' && TT.covers(r)) return null; // 여객 열차는 시각표가 맡는다
    if (kind === 'freight' && TT.covers(r) && H(nSp, 9) > FREIGHT_K) return null;
    return launch(r, dir, kind);
  };
  // 열차 하나를 run의 들어오는 끝에 놓는다. order가 있으면 시각표의 열차(timetable/service.js): 설 역, 서는 시간, 속도를 따른다
  const launch = (r, dir, kind, order) => {
    const sp = SPEC[kind], list = kind === 'itx' ? itxCars(order?.n) : sp.cars;
    let off = 0; const cars = list.map((c, i) => { const part = c < 0 ? ~c : c, L = LEN[part], o = off + L / 2; off += L + GAP; return { part, near: nearName(part, i, list.length, c < 0, order?.accent), flip: c < 0, L, o, col: part === 4 ? BOX[floor(H(nSp, i + 11) * BOX.length)] : null }; });
    // 설 곳: 열차 가운데(앞에서 lt/2)가 승강장 가운데, 꼬리,머리가 run 안. 머리 거리 U 순
    const lt = off - GAP, plan = kind === 'freight' ? [] : (order ? order.plan : (r.stops || []).filter(q => kind === 'mugunghwa' || kind === 'emu' || q.k >= 1).map(q => ({ q })))
      .map(({ q, dwell }) => ({ q, dwell, U: (dir > 0 ? q.s : r.L - q.s) + lt / 2 })).filter(o => o.U - lt > 10 && o.U < r.L - 10).sort((a, b) => a.U - b.U);
    const vm = r.hs && kind === 'ktx' ? hsWx() : order?.v || sp.v; if (vm <= 0) return null; /* 레일 64도 넘으면 고속선 운행 중지(빈 출발 자리) */
    const v0 = plan.length ? min(vm, brakeV(plan[0].U, .1)) : vm;
    const tn = { r, dir, u: 0, v: v0, vmax: vm, kind, cars, len: off, plan, pi: 0, dwell: 0, acc: sp.a || ACCEL, order }; tn.v = min(v0, curveV(tn)); trains.push(tn); for (const c of cars) { fine(c.near + ':lite'); fine(c.near); }
    stats.spawned[kind]++; if (order) stats.timetable++; return true;
  };
  const tick = dt => {
    now += dt;
    if (Number.isFinite(px)) {
      trains = trains.filter(t => { const h = at(t.r, t.dir > 0 ? t.u : t.r.L - t.u); return t.u - t.len < t.r.L && hypot(h[0] - px, h[2] - pz) < 3000; });
      const g = globalThis.__game, o = TT.step(dt, { px, pz, h: g?.clockH?.() ?? g?.hour, top: hsWx(), rnd: H(nSp, 5), free: p => trains.length < 3 && !trains.some(t => t.r === p.r) });
      if (o) { nSp++; launch(o.r, o.dir, o.kind, o); }
      BD.update(dt, px, pz, plats); PP.update(dt, px, pz, plats, runs, trains);
      if (trains.length < 3 && now >= nextT && runs.length) { const dn = dayNow(), R = runs.reduce((t, r) => t + (r.L >= 600 ? rateNow(r, dn) : 0), 0) || 1e-3; nextT = now + (spawn() !== false ? (0.5 + H(nSp, 3)) / R : 5); }
    }
    uNight.value = Math.max({ night: 1, sunset: .5 }[globalThis.__game?.env?.tod] || 0, globalThis.__game?.env?.dark || 0);
    let kindsChanged = false;
    let n = 0; const detail = fineGraphics() ? FINE_M ** 2 : 0, low = globalThis.__game?.mobile?.lowSpecActive, reach = (low ? NEAR_LOW_M : NEAR_M) ** 2, reach2 = (low ? LITE_LOW_M : LITE_M) ** 2;
    for (const m of near.values()) if (m) m.count = 0;
    for (const t of trains) {
      if (t.dwell > 0) { t.v = max(0, t.v - DECEL * dt); t.dwell -= dt; if (t.dwell <= 0) { t.dwell = 0; t.pi++; } }
      else {
        const o = t.plan[t.pi];
        // 제동 곡선 아래로(tick마다 a dt씩 줄여 남은 거리 d에 딱 서는 속도), 한 번에 a dt보다 세게 줄이지 않음
        let v = min(t.vmax, t.v + t.acc * dt); if (o) v = max(min(v, brakeV(o.U - t.u, dt)), t.v - DECEL * dt);
        v = max(min(v, curveV(t)), min(v, t.v - DECEL * dt)); /* 곡선 제한(curveLimits) */
        t.v = max(0, v); t.u += t.v * dt;
        if (o && (t.u >= o.U - 1e-4 || (t.v < .02 && o.U - t.u < .002))) {
          // 자리에 맞춤(마지막 걸음 몫만큼 덜 감, 1 mm 안); 속도는 다음 tick에 0(한 tick에 a dt보다 세게 줄이지 않게)
          t.u = o.U; t.dwell = o.dwell || (t.kind === 'emu' ? EMU_DWELL : DWELL[o.q.k]);
          const e = { t: round(now * 10) / 10, x: o.q.x, z: o.q.z, k: o.q.k, kind: t.kind, dwell: t.dwell }; arrivals.push(e); if (arrivals.length > 32) arrivals.shift(); stats.arrivals++; api.onArrive?.(e);
        }
      }
      for (const c of t.cars) {
        const uc = t.u - c.o; if (uc < c.L * .35 || uc > t.r.L - c.L * .35 || n >= CAP) continue;
        const sf = t.dir > 0 ? uc + c.L * .35 : t.r.L - uc - c.L * .35, sb = t.dir > 0 ? uc - c.L * .35 : t.r.L - uc + c.L * .35;
        // 방향,기울기는 앞뒤 대차 점, 몸통 가운데는 선로 위 점(대차 중점은 곡선,이음 꺾임에서 안쪽으로 b²/8R만큼 들어간다)
        const f = at(t.r, sf), b = at(t.r, sb), cp = at(t.r, t.dir > 0 ? uc : t.r.L - uc), dx = f[0] - b[0], dy = f[1] - b[1], dz = f[2] - b[2], h = hypot(dx, dz) || 1;
        EU.set(-atan2(dy, h), atan2(dx, dz) + (c.flip ? PI : 0), 0);
        mesh.setMatrixAt(n, M.compose(V.set(cp[0], cp[1], cp[2]), Q.setFromEuler(EU), ONE));
        const cl = c.col || [1, 1, 1], d2 = (cp[0] - px) ** 2 + (cp[2] - pz) ** 2, q = (d2 < detail ? fine(c.near + ':fine') : null) || (d2 < reach ? fine(c.near) : null) || (d2 < reach2 ? fine(c.near + ':lite') : null);
        // 정밀 모델로 그리는 차는 먼 모델에서 접는다(종류 -1). 자리는 mesh에도 그대로 둔다
        if (q) { q.setMatrixAt(q.count, M); q.instanceColor.array.set(cl, q.count * 3); q.count++; }
        const kind = q ? -1 : c.part;
        if (kindA.array[n] !== kind) { kindA.array[n] = kind; kindsChanged = true; }
        mesh.instanceColor.array.set(cl, n * 3); n++;
      }
    }
    if(local){
      local.tick(dt,px,pz);
      CX.update(dt,trains.length?trains.concat(local.trains):local.trains,allRuns);
    }else CX.update(dt, trains, runs);
    for (const m of near.values()) if (m) { m.visible = m.count > 0; if (m.visible) { uploadTransforms(m, m.count); m.computeBoundingSphere(); } }
    mesh.count = n; stats.active = trains.length; stats.cars = n;
    if (n) uploadTransforms(mesh, n);
    // Unlike transforms, unchanged kinds can reappear after a shorter train.
    // Send all 36 tags on change so even the unused tail stays in sync.
    if (kindsChanged) kindA.needsUpdate = true;
  };
  const loop = ts => { raf = 0; if (dead) return; const dt = last ? min(.1, (ts - last) / 1000) : 0; last = ts; tick(dt); if (runs.length || trains.length || local?.runs.length) raf = requestAnimationFrame(loop); else last = 0; };
  const kick = () => { if (!raf && !dead && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(loop); };
  const api = {
    stats, mesh, tick, timetable: TT, platform: PP, get trains() { return trains; }, get all() { return local?.trains?.length ? trains.concat(local.trains) : trains; } /* 소리와 매연(app-ext/scene-movers.js) */, get runs() { return runs; }, get arrivals() { return arrivals; }, onArrive: null,
    // 서 있는 열차: [{ kind, x, z, k, left 남은 초 }]
    get dwelling() { return trains.filter(t => t.dwell > 0).map(t => { const q = t.plan[t.pi].q; return { kind: t.kind, x: q.x, z: q.z, k: q.k, left: t.dwell }; }); },
    // railways.js가 지방 선로를 다시 만들 때: 각 조각 [[x, z, 노반 높이], ...]
    setTracks(segs, pl, extension) { plats = pl || []; runs = findStops(buildRuns(segs), plats); TT.setRuns(runs); attach(extension); stats.stops = runs.reduce((n, r) => n + r.stops.length, 0); stats.runs = runs.length; stats.hsRuns = runs.filter(r => r.hs).length; stats.ktxRuns = runs.filter(r => r.ktx).length; kick(); },
    setPlayer(x, z) { px = x; pz = z; kick(); },
    // railways.js가 찾은 건널목(level-crossings.js set), 교통이 서야 할 찻길 위 점(경보 중)
    setCrossings(cs) { CX.set(cs || []); kick(); }, shut: () => CX.shut(), open: () => CX.open(), crossings: CX,
    // 열차와 시계를 처음으로(시험: 실제 시간으로 돈 rAF 몫을 지움)
    reset() { TT.reset(); local?.reset(); trains = []; arrivals = []; stats.arrivals = 0; now = 0; nSp = 0; nextT = 0; last = 0; mesh.count = 0; for (const m of near.values()) if (m) m.count = 0; },
    dispose() { dead = true; attach(); if (raf) cancelAnimationFrame(raf); CX.dispose(); BD.dispose(); PP.dispose(); mesh.removeFromParent(); geo.dispose(); mat.dispose(); maker?.terminate(); for (const m of near.values()) m?.geometry.dispose(); near.clear(); nearMat.dispose(); },
  };
  return api;
}
