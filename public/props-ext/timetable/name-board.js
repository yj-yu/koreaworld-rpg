// 지방 역 승강장의 역명판: 가운데에 역 이름과 영문, 양옆에 앞뒤 역. 출발 안내판(departure-board.js)과 같은 그림, 같은 메시를 써서 그리기가 늘지 않는다.
//   앞뒤 역은 시각표에서 이어지는 정차역이고(scripts/small-stations/neighbours.mjs) 실제 선로 방향에 맞춰 왼쪽과 오른쪽에 적는다.
//   판은 선로와 나란히 서고 양면이라, 뒷면은 좌우를 바꾼 그림을 쓴다. 모양과 색은 일반적인 것이다(추정).
import { alongAxis, signTitle } from '../small-stations/data.js';
import { crossCut } from './board-sites.js';
export const AT = [-46, -16, 34], SIZE = [2.7, .675], BOTTOM = 1.05, ROW = 128;
const KO = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', plain = s => s ? signTitle(s.name) : '';

/** 그림의 두 줄(앞면, 뒷면)을 그린다. y0: 첫 줄의 위 */
export function paintNames(c, W, y0, here, [back, fore]) {
  const title = plain(here), baseline = title.includes('(') ? 32 : 38;
  for (const [k, l, r] of [[0, back, fore], [1, fore, back]]) {
    const y = y0 + k * ROW; c.fillStyle = '#f6f7f7'; c.fillRect(0, y, W, ROW); c.fillStyle = '#1f4e86'; c.fillRect(0, y + 88, W, ROW - 88);
    c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#14202c'; c.font = `800 50px ${KO}`; c.fillText(title, W / 2, y + baseline, 330); c.font = `500 17px ${KO}`; c.fillText(here.en, W / 2, y + 74, 330);
    c.fillStyle = '#fff'; c.font = `600 21px ${KO}`; c.textAlign = 'left'; if (l) c.fillText('◀ ' + plain(l), 14, y + 108, 220); c.textAlign = 'right'; if (r) c.fillText(plain(r) + ' ▶', W - 14, y + 108, 220);
  }
}
// Keep the central marker by the boarding area. On long platforms
// split each remaining stretch into three equal walking distances
// (end to sign, sign to halfway, halfway to the central marker).
function moveOuter(p, side) {
  const [cx, cz, ux, uz, len, , outline] = p;
  const t = (side * len + AT[1]) / 3;
  const centre = crossCut(outline, cx, cz, ux, uz, t, true);
  if (!centre || centre[1] - centre[0] < 3) return null;
  const m = (centre[0] + centre[1]) / 2;
  // A tapered or split platform may have room at the middle of the
  // panel but not at both posts. Fall back to the original position.
  for (const d of [-SIZE[0] / 2, SIZE[0] / 2]) {
    const edge = crossCut(outline, cx, cz, ux, uz, t + d, true);
    if (!edge || edge[0] > m - 1.5 || edge[1] < m + 1.5) return null;
  }
  return { t, m };
}

/** 판을 세울 자리. site: board-sites.js의 승강장, plat: railways.js 승강장. [{ x, y, z, ux, uz }] */
export function nameSites(plats, near, stations, stationIndex) {
  const out = [];
  for (const s of near) {
    const p = plats[s.platform] || plats.find(q => q[6] && Math.abs(q[2] - s.ux) < 1e-9 && Math.abs(q[3] - s.uz) < 1e-9 &&
      Math.abs(q[5] - s.y) < 1e-6 && Math.hypot(q[0] - s.x, q[1] - s.z) < 14);
    if (!p) continue;
    const [cx, cz, ux, uz, len, y, outline] = p;
    // One atlas serves every platform. On a fork, even two axes with
    // a positive dot product can disagree about the next station.
    let sign = 1;
    if (out.length && stations?.[stationIndex]) {
      const [left, right] = namesFor(stations, stationIndex, out);
      const [a, b] = alongAxis(stations, stationIndex, ux, uz);
      if (left !== right && a === right && b === left) sign = -1;
    }
    for (const base of AT) {
      const c = Math.abs(base) < len / 2 - 6 && crossCut(outline, cx, cz, ux, uz, base);
      if (!c || c[1] - c[0] < 3) continue;
      const moved = len >= 180 && base !== AT[1] ? moveOuter(p, Math.sign(base)) : null;
      const t = moved?.t ?? base, m = moved?.m ?? (c[0] + c[1]) / 2;
      out.push({ x: cx + ux * t - uz * m, y, z: cz + uz * t + ux * m, ux: ux * sign, uz: uz * sign });
    }
  }
  return out;
}
/** 꼭짓점을 더한다. quad(네 점, uv 8개 또는 없음): departure-board.js의 것. v0: 두 줄이 그림에서 차지하는 v 구간 [[아래, 위], [아래, 위]] */
export function addNames(quad, sites, v) {
  const [w, h] = SIZE, a = w / 2, T = .04;
  for (const { x, y, z, ux, uz } of sites) {
    const P = (t, o, k) => [x + ux * t - uz * o, y + k, z + uz * t + ux * o], y0 = BOTTOM, y1 = y0 + h;
    // Share each corner across the faces that meet there.
    const a0 = P(-a, T, y0), b0 = P(a, T, y0), c0 = P(a, -T, y0), d0 = P(-a, -T, y0);
    const a1 = P(-a, T, y1), b1 = P(a, T, y1), c1 = P(a, -T, y1), d1 = P(-a, -T, y1);
    quad(a0, b0, b1, a1, [0, v[0][0], 1, v[0][0], 1, v[0][1], 0, v[0][1]]);
    quad(c0, d0, d1, c1, [0, v[1][0], 1, v[1][0], 1, v[1][1], 0, v[1][1]]);
    quad(d1, a1, b1, c1); quad(a0, d0, d1, a1); quad(c0, b0, b1, c1);
    for (const side of [-1, 1]) {
      const mid = side * (a - .1), e = .04, top = y0 + .02;
      const low = mid - e, high = mid + e;
      const a0 = P(high, e, -.02), b0 = P(high, -e, -.02), c0 = P(low, -e, -.02), d0 = P(low, e, -.02);
      const a1 = P(high, e, top), b1 = P(high, -e, top), c1 = P(low, -e, top), d1 = P(low, e, top);
      quad(a0, b0, b1, a1); quad(c0, d0, d1, c1);
      quad(d0, a0, a1, d1); quad(b0, c0, c1, b1);
    }
  }
}
export const namesFor = (stations, i, sites) => (sites.length && stations?.[i] ? alongAxis(stations, i, sites[0].ux, sites[0].uz) : null);
