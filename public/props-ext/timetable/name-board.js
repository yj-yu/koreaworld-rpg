// 지방 역 승강장의 역명판: 가운데에 역 이름과 영문, 양옆에 앞뒤 역. 출발 안내판(departure-board.js)과 같은 그림, 같은 메시를 써서 그리기가 늘지 않는다.
//   앞뒤 역은 시각표에서 이어지는 정차역이고(scripts/small-stations/neighbours.mjs) 실제 선로 방향에 맞춰 왼쪽과 오른쪽에 적는다.
//   판은 선로와 나란히 서고 양면이라, 뒷면은 좌우를 바꾼 그림을 쓴다. 모양과 색은 일반적인 것이다(추정).
import { alongAxis } from '../small-stations/data.js';
import { crossCut } from './board-sites.js';
export const AT = [-46, -16, 34], SIZE = [2.7, .675], BOTTOM = 1.05, ROW = 128;
const KO = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', plain = s => s?.name.replace(/\(.*\)/, '') ?? '';

/** 그림의 두 줄(앞면, 뒷면)을 그린다. y0: 첫 줄의 위 */
export function paintNames(c, W, y0, here, [back, fore]) {
  for (const [k, l, r] of [[0, back, fore], [1, fore, back]]) {
    const y = y0 + k * ROW; c.fillStyle = '#f6f7f7'; c.fillRect(0, y, W, ROW); c.fillStyle = '#1f4e86'; c.fillRect(0, y + 88, W, ROW - 88);
    c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#14202c'; c.font = `800 50px ${KO}`; c.fillText(plain(here), W / 2, y + 38, 330); c.font = `500 17px ${KO}`; c.fillText(here.en, W / 2, y + 74, 330);
    c.fillStyle = '#fff'; c.font = `600 21px ${KO}`; c.textAlign = 'left'; if (l) c.fillText('◀ ' + plain(l), 14, y + 108, 220); c.textAlign = 'right'; if (r) c.fillText(plain(r) + ' ▶', W - 14, y + 108, 220);
  }
}
/** 판을 세울 자리. site: board-sites.js의 승강장, plat: railways.js 승강장. [{ x, y, z, ux, uz }] */
export function nameSites(plats, near) {
  const out = [];
  for (const s of near) {
    const p = plats.find(q => q[6] && Math.abs(q[2] - s.ux) < 1e-9 && Math.abs(q[3] - s.uz) < 1e-9 && Math.abs(q[5] - s.y) < 1e-6 && Math.hypot(q[0] - s.x, q[1] - s.z) < 14); if (!p) continue;
    for (const t of AT) { const c = Math.abs(t) < p[4] / 2 - 6 && crossCut(p[6], p[0], p[1], p[2], p[3], t); if (!c || c[1] - c[0] < 3) continue; const m = (c[0] + c[1]) / 2; out.push({ x: p[0] + p[2] * t - p[3] * m, y: p[5], z: p[1] + p[3] * t + p[2] * m, ux: p[2], uz: p[3] }); }
  }
  return out;
}
/** 꼭짓점을 더한다. quad(네 점, uv 8개 또는 없음): departure-board.js의 것. v0: 두 줄이 그림에서 차지하는 v 구간 [[아래, 위], [아래, 위]] */
export function addNames(quad, sites, v) {
  const [w, h] = SIZE, a = w / 2, T = .04;
  for (const { x, y, z, ux, uz } of sites) {
    const P = (t, o, k) => [x + ux * t - uz * o, y + k, z + uz * t + ux * o], y0 = BOTTOM, y1 = y0 + h;
    // 앞면은 +o 쪽에서 보아 오른쪽이 축의 앞
    quad(P(-a, T, y0), P(a, T, y0), P(a, T, y1), P(-a, T, y1), [0, v[0][0], 1, v[0][0], 1, v[0][1], 0, v[0][1]]);
    quad(P(a, -T, y0), P(-a, -T, y0), P(-a, -T, y1), P(a, -T, y1), [0, v[1][0], 1, v[1][0], 1, v[1][1], 0, v[1][1]]);
    quad(P(-a, -T, y1), P(-a, T, y1), P(a, T, y1), P(a, -T, y1)); quad(P(-a, T, y0), P(-a, -T, y0), P(-a, -T, y1), P(-a, T, y1)); quad(P(a, -T, y0), P(a, T, y0), P(a, T, y1), P(a, -T, y1));
    for (const s of [-1, 1]) for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = s * (a - .1), e = .04, A = p ? [c + p * e, -p * e] : [c + q * e, q * e], B = p ? [c + p * e, p * e] : [c - q * e, q * e]; quad(P(B[0], B[1], -.02), P(A[0], A[1], -.02), P(A[0], A[1], y0 + .02), P(B[0], B[1], y0 + .02)); }
  }
}
export const namesFor = (stations, i, sites) => (sites.length && stations?.[i] ? alongAxis(stations, i, sites[0].ux, sites[0].uz) : null);
