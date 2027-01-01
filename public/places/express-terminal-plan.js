// Where things stand in the coach yards of the Seoul Express Bus Terminal (Sinbanpo-ro 176 and 194), without any drawing.
//   Local metres: u to the east and v to the south, turned with the buildings. Origin: landmark express-bus-terminal.
//   Bay places: OpenStreetMap contributors, ODbL (stops 1 to 51 of the Gyeongbu and Yeongdong building). What leaves from where:
//   ko.wikipedia.org, 서울고속버스터미널 (경부 영동선) and 센트럴시티터미널, state of March 2026, CC BY-SA 4.0.
//   추정 (estimates): floor levels, the pitch of the Honam bays, lanes and the way coaches turn. Notes: scripts/express-terminal.md
const { hypot, sin, cos, atan2, max, min, abs, sign, PI } = Math;
export const CX = 2384.968, CZ = 6855.046, RY = .3618, C = cos(RY), S = sin(RY);
export const toWorld = (u, v) => [CX + u * C + v * S, CZ - u * S + v * C];
export const toLocal = (x, z) => { x -= CX; z -= CZ; return [x * C - z * S, x * S + z * C]; };

/** Ground made level by scripts/fit-express-terminal.mjs */
export const YARDS = [
  { id: 'honam', x0: -153, x1: -84, z0: -78, z1: 92, y: 18.6 },
  { id: 'gyeongbu', x0: 88, x1: 341, z0: -72, z1: 50, y: 15.85, low: 13.4, from: 118, to: 224 },
];
export const yardLevel = (y, u) => y.low == null ? y.y : y.y + (y.low - y.y) * max(0, min(1, (u - y.from) / (y.to - y.from)));
export const [HONAM, GYEONGBU] = YARDS;

export const LEN = 12.1, REAR = 3.3, HALF = 1.27; // a coach: length, rear axle to tail, half its width
const W = 'west', N = 'north', E = 'east', DIR = { west: [-1, 0], north: [0, -1], east: [1, 0], south: [0, 1] };
/** Platform edge that the noses face */
export const EDGE = { [W]: 99.6, [N]: -62.4, [E]: -126 };
const U1 = [49.7, 43.2, 36.9, 29.4, 21.1, 13.4, 6.3, -1.6, -8.5, -15.8, -23.7, -31, -38.3, -46, -53.8, -61.3];
const U2 = [130.2, 136.9, 143.9, 149.5, 154.8, 160.1, 165.2, 171.4, 177.8, 184.6, 191.1, 197, 203, 209.7, 215.7, 221.5, 226.7, 232.2, 239.1, 245.1, 251.1, 256.3, 262.6, 268.6, 273.6, 278.8, 286.2, 292.3, 298.2, 304, 310.4, 315.9, 321.5, 326.8, 333.6];
export const BAYS = {
  gyeongbu: [...U1.map((v, i) => ({ n: i + 1, to: W, u: EDGE.west, v })), ...U2.map((u, i) => ({ n: i + 17, to: N, u, v: EDGE.north }))],
  honam: Array.from({ length: 39 }, (_, i) => ({ n: i + 1, to: E, u: EDGE.east, v: 76 - i * 3.9 })),
};
/** Signs over the bays: [first, last, line one, line two] */
export const GATES = {
  gyeongbu: [[1, 2, '부산', '부산사상'], [3, 3, '마산'], [4, 4, '창원'], [5, 5, '진주'], [6, 6, '울산', '통영 김해'], [7, 8, '동대구'], [9, 9, '포항', '경주 영천'], [10, 10, '경산', '구미 상주'], [11, 12, '대전', '대전청사'], [13, 13, '세종', '세종청사'], [14, 15, '천안'], [16, 16, '공주', '아산'],
    [17, 17, '예비'], [18, 18, '조치원', '금산'], [19, 19, '속초', '양양'], [20, 20, '삼척', '동해'], [21, 22, '예비'], [23, 23, '강릉', '경포해변'], [24, 24, '제천', '정선'], [25, 26, '원주', '문막'], [27, 27, '용인'], [28, 28, '이천'], [29, 29, '여주'], [30, 30, '영월', '춘천 부여'], [31, 31, '안동', '영주 태백'], [32, 32, '안성'], [33, 33, '평택'], [34, 36, '청주'], [37, 43, '예비'], [44, 51, '하차장']],
  honam: [[1, 5, '예비'], [6, 6, '녹동', '보성 장흥'], [7, 7, '완도', '진도 해남'], [8, 12, '광주'], [13, 13, '목포'], [14, 14, '예비'], [15, 15, '익산'], [16, 16, '정읍', '담양 나주'], [17, 17, '강진', '남원 김제'], [18, 18, '순천'], [19, 19, '여수', '광양'], [20, 20, '예비'], [21, 21, '유성'], [22, 22, '논산', '영광'], [23, 23, '예비'], [24, 24, '군산'], [25, 28, '전주'], [29, 29, '부안', '고창 순창'], [30, 30, '예비'], [31, 31, '충주', '괴산'], [32, 32, '청주'], [33, 33, '예비'], [34, 34, '당진', '태안'], [35, 35, '보령', '홍성'], [36, 36, '서산', '대산'], [37, 39, '예비']],
};
export const gateOf = (yard, n) => GATES[yard].find(g => n >= g[0] && n <= g[1]);

/** The one-way way round each yard, gate to gate, as corners [u, v, radius]. Bays lie to the right of it */
export const LOOPS = {
  gyeongbu: [[341, 30], [341, -46.2, 11], [240, -46.2, 30], [222, -38.5, 30], [124, -38.5, 12], [124, 43.5, 12], [226, 41, 40], [319, 33.5]],
  honam: [[-188, 80], [-148.4, 80, 11], [-148.4, -36, 11], [-222, -36.7]],
};
/** Rounds off the corners: points a step apart, [u, v, heading] with heading as the game's yaw (0 looks to +v) */
export function trace(corners, step = .5) {
  const P = [corners[0].slice(0, 2)];
  for (let i = 1; i < corners.length - 1; i++) {
    const [a, b, c] = [corners[i - 1], corners[i], corners[i + 1]], d0 = [a[0] - b[0], a[1] - b[1]], d1 = [c[0] - b[0], c[1] - b[1]], l0 = hypot(...d0), l1 = hypot(...d1); for (const [d, l] of [[d0, l0], [d1, l1]]) { d[0] /= l; d[1] /= l; }
    const half = Math.acos(max(-1, min(1, d0[0] * d1[0] + d0[1] * d1[1]))) / 2, cut = min(b[2] / Math.tan(half), l0 * .48, l1 * .48), r = cut * Math.tan(half), m = [d0[0] + d1[0], d0[1] + d1[1]], lm = hypot(...m), o = [b[0] + m[0] / lm * r / sin(half), b[1] + m[1] / lm * r / sin(half)];
    const A = [b[0] + d0[0] * cut, b[1] + d0[1] * cut], B = [b[0] + d1[0] * cut, b[1] + d1[1] * cut], a0 = atan2(A[1] - o[1], A[0] - o[0]); let da = atan2(B[1] - o[1], B[0] - o[0]) - a0; da = atan2(sin(da), cos(da));
    const n = max(2, Math.ceil(abs(da) * r / step)); for (let k = 0; k <= n; k++) P.push([o[0] + cos(a0 + da * k / n) * r, o[1] + sin(a0 + da * k / n) * r]);
  }
  P.push(corners.at(-1).slice(0, 2)); const out = [];
  for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue; const n = max(1, Math.round(L / step)), h = atan2(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, h]); }
  return out;
}
const CUT = 8, IN = 9.5; // radius of the turn out of a bay and into it
/** Rear axle of a coach standing in a bay */
export const berth = b => { const d = DIR[b.to], back = .45 + LEN - REAR; return { u: b.u - d[0] * back, v: b.v - d[1] * back, d, yaw: atan2(d[0], d[1]) }; };
/** All a coach does at a bay: { inn, out } lists of [u, v, yaw, reverse?] of its rear axle, half a metre apart. It turns right into the bay,
 *  backs out straight and then with its nose swinging toward the way out */
export function moves(yard, b, step = .5) {
  const { u, v, d, yaw } = berth(b), loop = trace(LOOPS[yard], step), way = [-d[1], d[0]].map(q => -q); // along the lane with the bay to the right: nose west drives south
  const lane = b.to === N ? LOOPS[yard][3][1] : LOOPS[yard][b.to === W ? 5 : 1][0], off = b.to === N ? abs(lane - v) : abs(lane - u);
  const at = (f, w) => [u - d[0] * f + way[0] * w, v - d[1] * f + way[1] * w], near = p => { let k = 0, m = 1e9; loop.forEach((q, i) => { const e = hypot(q[0] - p[0], q[1] - p[1]); if (e < m) { m = e; k = i; } }); return k; }, h = atan2(way[0], way[1]);
  const turn = (from, by) => from + atan2(sin(by - from), cos(by - from));
  // in: along the lane, a quarter circle to the right, straight up to the platform
  const inn = [], a = at(off, -IN), r = min(IN, off), y1 = turn(h, yaw); for (const q of loop.slice(0, near(a))) inn.push([...q, 0]);
  let n = Math.ceil(r * PI / 2 / step); for (let i = 0; i <= n; i++) { const t = i / n * PI / 2, f = off - r + r * cos(t), w = -IN + (r === IN ? 0 : IN - r) + r * sin(t); inn.push([...at(f, w), h + (y1 - h) * i / n, 0]); }
  const s = off - r; n = Math.ceil(s / step); for (let i = 1; i <= n; i++) inn.push([...at(s * (1 - i / n), 0), y1, 0]);
  // out: back, then back round until it lies along the lane, then forward
  const out = [], q = off - CUT, y0 = turn(h, yaw); n = Math.ceil(q / step); for (let i = 0; i <= n; i++) out.push([...at(q * i / n, 0), y0, 1]);
  n = Math.ceil(CUT * PI / 2 / step); for (let i = 1; i <= n; i++) { const t = i / n * PI / 2; out.push([...at(q + CUT * sin(t), -CUT * (1 - cos(t))), y0 + (h - y0) * i / n, 1]); }
  for (const p of loop.slice(near(at(off, -CUT)) + 1)) out.push([...p, 0]);
  return { inn, out };
}
/** Corners of a coach whose rear axle is at p */
export const outline = ([u, v, yaw], m = 0) => { const fx = sin(yaw), fz = cos(yaw), f = LEN - REAR + m, r = -REAR - m, w = HALF + m; return [[f, w], [f, -w], [r, -w], [r, w]].map(([a, b]) => [u + fx * a + fz * b, v + fz * a - fx * b]); };
/** Do two outlines touch? */
export function touch(P, Q) { for (const [A, B] of [[P, Q], [Q, P]]) for (let i = 0; i < 4; i++) { const [a, b] = [A[i], A[(i + 1) % 4]], n = [b[1] - a[1], a[0] - b[0]], p = A.map(c => c[0] * n[0] + c[1] * n[1]), q = B.map(c => c[0] * n[0] + c[1] * n[1]); if (max(...p) < min(...q) || max(...q) < min(...p)) return false; } return true; }

/** Bays whose coaches come and go. The bays next to them that the turning noses need stay empty (worked out in tests/express-terminal.mjs) */
export const MOVING = { gyeongbu: [3, 7, 19, 24], honam: [9, 17, 26] };
/** Parking deck over the Yeongdong yard, drawn on columns */
export const DECK = { x0: 172.2, x1: 223.2, z0: -64.8, z1: 36.5 };
/** Low concourse of the Honam building with cars on its roof */
export const CONCOURSE = { x0: -118, x1: -83.2, z0: -78.5, z1: 92 };
