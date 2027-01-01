// 1톤 트럭과 5톤급 견인차가 함께 쓰는 캡오버 운전실 도구. 옆 윤곽(높이마다 앞면 z)과 폭(높이마다 반너비)을 표로 받아
// 앞면, 둥근 모서리, 옆면을 한 곡면으로 잇는다. 등, 그릴, 틈선은 가운데에서 잰 둘레 거리 s로 놓아 모서리를 감아 돈다. 상표 없는 일반형, 치수 추정.
import { PI, C, raw, box, bar, tube, cyl, prism, roundPoly, rect, circle, inset, surface, patch, decal, line, glassTone, both, uniq, lin } from './kit.js';
const { sin, cos, abs, min, max, sqrt, sign, ceil, hypot } = Math;

export const SILVER = 0xb8bdc6; // 은회색 금속: exterior.js가 어느 차체색에서도 금속으로 그리는 색
// 햇빛 아래 누렇게 뜨지 않는 검은 플라스틱(G = B, R이 조금 낮은 어두운 색도 차체 색을 곱하지 않는다)
export const ink = v => (Math.min(v - 1, Math.round(v * .97)) << 16) + v * 257;
export const YELLOW = 0xe6a712; // 차체 색을 곱하지 않는 노랑(b < .2 r, g < .4: 더 밝으면 veh 셰이더가 택시 지붕등으로 본다)
export const REFLECT = 0xc01e12; // 반사판 빨강(b < .6 g: 미등으로 켜지지 않는다)
const BLACK = ink(24);
const table = tab => y => { let i = 1; while (i < tab.length - 1 && y > tab[i][0]) i++; const [a, b] = [tab[i - 1], tab[i]], t = max(0, min(1, (y - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
// 좌우 한 쌍의 윤곽: 뒤집어도 감는 방향이 같다
export const pair = fn => both(S => fn(p => S > 0 ? p : p.map(([a, b]) => [-a, b]).reverse(), S));

export function cabForm({ face, wide, zr, belt, c, cr, bow, back = .05 }) {
  const zf = table(face), w = table(wide), ys = uniq([...face, ...wide].map(p => p[0])), yb = ys[0], yt = ys.at(-1), q = PI / 2 * sqrt((c * c + cr * cr) / 2), a = y => w(y) - c;
  const zb = y => { const k = max(0, (y - yt + back) / back); return zr + back * (1 - sqrt(max(0, 1 - k * k))); }, end = y => zf(y) - bow - cr;
  const P = (s, y) => { const S = sign(s) || 1, d = abs(s), A = a(y); if (d > A + q) return [S * w(y), y, end(y) - (d - A - q)]; const h = max(0, d - A) / q * PI / 2, x = min(d, A) + c * sin(h); return [S * x, y, zf(y) - bow * (x / w(y)) ** 2 - cr * (1 - cos(h))]; };
  const out = (s, y) => { const h = max(0, min(1, (abs(s) - a(y)) / q)) * PI / 2; return [sign(s) * sin(h), .02, cos(h)]; }, S0 = (t, y) => sign(t) * (abs(t) <= 1 ? abs(t) * a(y) : a(y) + (abs(t) - 1) * q);
  return { zf, w, zb, end, ys, yb, yt, zr, belt, c, cr, q, W: w(belt), on: surface(P, out), at: surface((t, y) => P(S0(t, y), y), (t, y) => out(S0(t, y), y)), s: S0, plan: (x, y) => P(x, y)[2], side: S => surface((z, y) => [S * w(y), y, z], [S, .02, 0]) };
}
const TS = [0, .5, 1, 1.25, 1.5, 1.75, 2];
// door: {z0, z1(y), y0, y1}. low: 옆면이 시작하는 높이(그 아래는 바퀴집 판). glass: [t, y0, y1, 유리 물체]. col: 높이로 정하는 칠
export function cabShell(s, K, paint, { door: D, glass: G, low = 0, col = () => paint } = {}) {
  const ys = uniq([...K.ys, ...(low ? [low] : []), D.y0, D.y1, G[1], G[2], (G[1] + G[2]) / 2]), ts = uniq([...TS, G[0]].flatMap(t => [-t, t])), up = [G[1], (G[1] + G[2]) / 2, G[2]];
  s.next(34); patch(s, col, K.at, ts, ys, 0, (t, y) => abs(t) < G[0] && y > G[1] && y < G[2] ? null : s);
  G[3].next(40); patch(G[3], C.glass, K.at, ts.filter(t => abs(t) <= G[0] + 1e-6), up);
  { const tn = glassTone(G[1], G[2], 96, 30), g = G[3]; for (let i = 0; i < g.p.length; i += 3) { const h = tn(g.p[i], g.p[i + 1]); [16, 8, 0].forEach((b, k) => g.c[i + k] = lin(h >> b & 255)); } }
  both(S => { const f = (t, y) => { const a = K.zb(y), z1 = D.z1(y), e = K.end(y); return t < 1 ? a + (D.z0 - a) * t : t < 2 ? D.z0 + (z1 - D.z0) * (t - 1) : z1 + (e - z1) * (t - 2); };
    s.next(34); patch(s, paint, surface((t, y) => [S * K.w(y), y, f(t, y)], [S, .02, 0]), [0, 1, 2, 3], ys, 0, (t, y) => t > 1 && t < 2 && y > D.y0 && y < D.y1 || t < 2 && y < low ? null : s); });
  s.next(34); for (let i = 1; i < ys.length; i++) { const [a, b] = [ys[i - 1], ys[i]]; s.quad(paint, [K.w(a), a, K.zb(a)], [-K.w(a), a, K.zb(a)], [-K.w(b), b, K.zb(b)], [K.w(b), b, K.zb(b)]); }
  // 지붕: 가운데가 살짝 솟는다
  const T = K.yt, z0 = K.zb(T), row = ts.map(t => { const [x, , z] = K.at(t, T), h = .03 * (1 - (x / K.w(T)) ** 2); return [[x, T, z0], [x, T + h, z0 + .10], [x, T + h * .8, max(z0 + .12, z - .10)], [x, T, z]]; });
  for (let i = 1; i < row.length; i++) for (let k = 1; k < 4; k++) s.quad(paint, row[i - 1][k - 1], row[i - 1][k], row[i][k], row[i][k - 1]);
}
// 앞유리 둘레의 얇은 고무와 둥근 모서리
export function screenSeal(s, K, [t, y0, y1], { rim = .013, r = .05, col = BLACK } = {}) {
  const e = y => K.s(t, y), hole = [[-e(y0), y0], [e(y0), y0], [e(y1), y1], [-e(y1), y1]], O = roundPoly(inset(hole, -.012), .03, 3), I = roundPoly(inset(hole, rim), r, 3), n = O.length; s.next(60);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = max(1, ceil(hypot(O[j][0] - O[i][0], O[j][1] - O[i][1]) / .09)), m = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; for (let u = 0; u < k; u++) { const [a, b, c, d] = [m(O[i], O[j], u / k), m(O[i], O[j], (u + 1) / k), m(I[i], I[j], (u + 1) / k), m(I[i], I[j], u / k)]; s.quad(col, K.on(...a, .008), K.on(...b, .008), K.on(...c, .009), K.on(...d, .009)); } }
}
// 앞쪽이 A필러를 따라 기운 문짝: 바깥판, 안쪽 카드, 두께
export function doorLeaf(d, K, D, paint, S, inner) {
  const ys = uniq([D.y0, ...K.ys.filter(y => y > D.y0 && y < D.y1), D.y1]), f = (t, y) => D.z0 + (D.z1(y) - D.z0) * t, at = (t, y, i) => [S * (K.w(y) - i), y, f(t, y)], q = (c, ...v) => d.quad(c, ...(S > 0 ? v : v.reverse())), e = .05;
  d.next(34); patch(d, paint, surface((t, y) => at(t, y, 0), [S, .02, 0]), [0, 1], ys); d.next(20);
  for (let i = 1; i < ys.length; i++) { const [a, b] = [ys[i - 1], ys[i]]; q(inner, at(1, a, e), at(0, a, e), at(0, b, e), at(1, b, e)); q(BLACK, at(0, a, e), at(0, a, 0), at(0, b, 0), at(0, b, e)); q(BLACK, at(1, a, 0), at(1, a, e), at(1, b, e), at(1, b, 0)); }
  q(BLACK, at(0, D.y0, e), at(1, D.y0, e), at(1, D.y0, 0), at(0, D.y0, 0)); q(BLACK, at(0, D.y1, 0), at(1, D.y1, 0), at(1, D.y1, e), at(0, D.y1, e));
}
export const doorEdge = (D, g = .004) => [[D.z0 - g, D.y0 - g], [D.z1(D.y0) + g, D.y0 - g], [D.z1(D.belt) + g, D.belt], [D.z1(D.y1) + g, D.y1 + g], [D.z0 - g, D.y1 + g]];
export function sideGlass(d, on, poly, rim = .016) { const y = poly.map(p => p[1]); decal(d, BLACK, on, inset(poly, -.004), .003, .4); decal(d, glassTone(min(...y), max(...y), 90, 28), on, inset(poly, rim), .006, .4); }
// 전조등: 은색 반사판, 검은 테, 둥근 등, 바깥쪽 황색 방향등
export function headlamp(s, on, poly, { beams, amber, rim = .010 }) {
  pair(m => { const p = m(poly); decal(s, ink(26), on, inset(p, -rim), .003, .06); decal(s, SILVER, on, inset(p, rim * .2), .011, .06); if (amber) decal(s, C.amber, on, m(amber), .016, .06);
    for (const [x, y, r] of beams) { decal(s, raw(120), on, m(circle(x, y, r + .007, 14)), .015, .05); decal(s, C.lamp, on, m(circle(x, y, r, 14)), .020, .05); } });
}
export function mirror(d, S, x, y, z, { w = .17, h = .32, out = .10, y0 = y - h * .42, y1 = y + h * .42, dz = .09, r = .010 } = {}) {
  const X = x + out; for (const a of [y0, y1]) tube(d, BLACK, [[S * (x - .02), a, z], [S * (X + w * .4), a, z + dz]], r, 4, 0, false);
  d.at([S * (X + w / 2), y, z + dz], [0, S * .16, 0], q => { const p = roundPoly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], w * .24, 2); prism(q, ink(34), p, 'z', -.03, .05, .022, [], 50); q.must.add(q.id); const g = surface((a, b) => [a, b, -.03], [0, 0, -1]); decal(q, SILVER, g, inset(p, .014), .003, 1); });
}
// 와이퍼: 축, 팔, 날. (a) 축, (b0, b1) 날의 양끝, 모두 (s, y)
export function wiper(s, on, a, b0, b1) { const m = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2]; cyl(s, BLACK, on(...a, 0), on(...a, .03), .017, 6); bar(s, BLACK, on(...a, .028), on(...m, .034), .018, .012); bar(s, BLACK, on(...b0, .016), on(...b1, .016), .010, .026); }
// 노랑과 검정 빗금 띠
export function hazard(s, on, x0, x1, y0, y1, n, lean = .6, off = .004) { decal(s, YELLOW, on, rect(x0, x1, y0, y1), off, 2); const h = (y1 - y0) * lean, p = (x1 - x0 - h) / n; for (let i = 0; i < n; i++) { const a = x0 + p * (i + .25), b = a + p * .5; decal(s, raw(28), on, [[a, y0], [b, y0], [b + h, y1], [a + h, y1]], off + .004, 2); } }
