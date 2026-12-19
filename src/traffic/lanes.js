import { Mmin, Mmax, Mfloor, Mround } from './math.js';
// Shared by traffic, bus stops, work zones and the player's autopilot.

const curbAt = (A, e, s) => { const f = Mmax(0, Mmin(1, s / e.L)) * (A.length - 1), i = Mmin(A.length - 2, Mfloor(f)); return A.length < 2 ? A[0] : A[i] + (A[i + 1] - A[i]) * (f - i); };
// s(간선 위 거리)를 주면 그 지점의 실제 차도 폭, 없으면 간선 대표값. 양방향 도로는 지도 선과 그려진 차도 중심이
// 어긋난 곳이 있어 실제 양쪽 보도 사이 가운데를 중앙선으로 본다.
// 짝 없는 일방로는 청크 도로선(차도 중심)과 3m 안에서 맞춘 선이라 오른쪽도 w/2+1m를 넘지 않는다(합류부 옆 램프까지 재는 것 방지).
export const laneRight = (e, s) => Mmin(s >= 0 && e.taperEnd && !e.forkEnd ? Mmax(0, e.L - s) * e.taperEnd : 1e9,
  e.slipLimit ?? 1e9, e.forkOuter ? e.w * 0.5 : e.ow ? e.w * 0.5 + 1 : 1e9, s >= 0 && e.crA ? curbAt(e.crA, e, s) : e.cr || e.w * 0.5);
const laneLeft = (e, s) => (s >= 0 && e.clA ? curbAt(e.clA, e, s) : e.cl || e.w * 0.5);
const laneSpan = (e, s, L = laneLeft(e, s), right) => {
  if (e.ys && !e.kr) return -e.w * 0.5;
  if (e.sh) return 0; // 한 차도에 겹쳐 그려진 반대 방향 일방 선(hd-traffic.js sharedRoads): 선 오른쪽만 쓴다
  if (!e.sep && !e.ow) return L < 0 ? -L : ((right ?? laneRight(e, s)) - L) * 0.5;
  if (s >= 0 && e.forkStart) L = Mmin(L, s * e.forkStart);
  if (s >= 0 && e.forkEnd) L = Mmin(L, (e.L - s) * e.forkEnd);
  const m = Mmax(-L, -(e.sep || e.w) * 0.5);
  // 정밀도로지도 1차로가 두 일방 지도선 가운데보다 왼쪽이면(맞은편도 조사 차로를 따를 때, hd-traffic.js medians) 그 차로까지 쓴다(연석 안에서).
  return s >= 0 && e.hd?.lm && e.sep ? Mmax(-L, 1 - e.sep, Mmin(m, e.hd.ln.at(s, 0) - 1.6)) : m;
};

// e.nl: OSM 차로 수(public/carjack/street-traffic.js가 채움). 그린 차도 폭보다 많을 수는 없다
// e.hd.ln: 정밀도로지도 차로 중심(public/traffic-ext/hd-traffic.js, 플레이어 근처 간선만). 있으면 차로 수와 횡 위치를 그대로 따른다.
export const laneCount = e => (e.hd?.ln ? Mmin(6, e.hd.ln.n) : e.krLanes || (e.ys && !e.ow && !e.kr ? 1 : Mmax(1, Mmin(e.nl || 4, 4, Mround((laneRight(e) - laneSpan(e)) / 3.4)))));
export const laneMin = (e, wid, s) => (e.sep || e.ys || e.ow ? laneSpan(e, s) : -laneLeft(e, s)) + wid * 0.5 + 0.3;
export const laneOffset = (e, lane, wid = 1.9, s = -1) => {
  // 조사된 차로들이 그려진 차도 밖으로 0.6 m 넘게 나가면(지도와 차도가 몇 m 어긋난 간선) 간격은 그대로 두고 넘친 만큼 통째로 차도 안으로 옮긴다.
  // 예전에는 차도 가장자리 한계에 두 차로가 함께 눌려 한 줄로 겹쳤다(올림픽대로 서쪽 11288, 버스가 서 있는 줄 위로 들어감).
  if (s >= 0 && e.hd?.ln) {
    const L = e.hd.ln, v = L.at(s, lane);
    if (v != null) {
      const first = lane === 0 ? v : L.at(s, 0);
      const last = lane === L.n - 1 ? v : L.n === 1 ? first : L.at(s, L.n - 1);
      const a = first - laneMin(e, wid, s) + 0.6;
      const b = last - laneRight(e, s) + wid * 0.5 - 0.3;
      return v - (a < 0 && b < 0 ? Mmax(a, b) : b > 0 && a > 0 ? Mmin(a, b) : 0);
    }
  }
  if(e.krLanes) {
    const half=laneLeft(e,s);
    const outer=Mmax(0,Mmin(half-2.2,(half-2.7)*17/12,half-wid*.5-.3));
    return Mmin(outer,3.4*lane-outer);
  }
  // Reuse this cross section only within the sample. Curbs can change as tiles load.
  const left = laneLeft(e, s), right = laneRight(e, s);
  const a = laneSpan(e, s, left, right);
  const b = s < 0 ? right : Mmin(laneRight(e, Mmax(0, s - 5)), right, laneRight(e, s + 5));
  const n0 = laneCount(e);
  // 차도가 좁아지는 곳은 차로 수를 줄여(바깥 차로가 안쪽으로 합류) 나란히 겹치지 않는다.
  const n = s >= 0 && n0 > 1 ? Mmax(1, Mmin(n0, Mfloor((b - a) / 3))) : n0;
  lane = Mmin(lane, n - 1);
  const o = e.ys && !e.ow && !e.kr ? Mmin(3.1, Mmax(0.8, e.w * (e.w < 9 ? 0.15 : 0.22))) : n === 1 && !e.sep && !e.ow ? a + Mmin(3.1, Mmax(0.8, (b - a) * 0.44)) : a + (b - a) * (lane + 0.5) / n;
  const lo = (e.sep || e.ys || e.ow ? a : -left) + wid * 0.5 + 0.3;
  const hi = b - (wid * 0.5 + 0.3);
  return lo > hi ? (lo + hi) * 0.5 : Mmax(lo, Mmin(hi, o));
};
// 좌회전 전용차로(정밀도로지도 차로에서 찾은 포켓, hd-traffic.js pocket): 들어간 차(ag.pk)는 그 중심을 따른다.
export const ownOff = (ag, e, s) => ag.pk === e && e.hd?.ln?.pk ? e.hd.ln.pk.at(s) + laneOffset(e, 0, ag.wid, s) - e.hd.ln.at(s, 0) : laneOffset(e, ag.lane, ag.wid, s);
