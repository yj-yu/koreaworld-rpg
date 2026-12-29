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
  // 두 길이 갈라지는 쐐기를 반씩 쓰되 나가는 쪽은 50 cm, 정지선 쪽은 30 cm쯤을 비운다(추정): 돌아 나오는 차의 모서리가 맞은편 정지선에 선 차를 스쳤다(왕십리)
  if (s >= 0 && e.forkStart) L = Mmin(L, Mmax(0, s * e.forkStart - .5));
  if (s >= 0 && e.forkEnd) L = Mmin(L, (e.L - s) * Mmax(e.forkEnd * .5, e.forkEnd - .02));
  const m = Mmax(-L, -(e.sep || e.w) * 0.5);
  // 정밀도로지도 1차로가 두 일방 지도선 가운데보다 왼쪽이면(맞은편도 조사 차로를 따를 때, hd-traffic.js medians) 그 차로까지 쓴다(연석 안에서).
  return s >= 0 && e.hd?.lm && e.sep ? Mmax(-L, 1 - e.sep, Mmin(m, e.hd.ln.at(s, 0) - 1.6)) : m;
};

// e.nl: OSM 차로 수(public/carjack/street-traffic.js가 채움). 그린 차도 폭보다 많을 수는 없다
// e.hd.ln: 정밀도로지도 차로 중심(public/traffic-ext/hd-traffic.js, 플레이어 근처 간선만). 있으면 차로 수와 횡 위치를 그대로 따른다.
// A surveyed surface merge can have more lanes than either 2D projection.
export const laneCount = e => e.fitLanes || (e.hd?.ln ? Mmin(6, e.hd.ln.n) : e.deckLanes || e.krLanes || (e.ys && !e.ow && !e.kr ? 1 : Mmax(1, Mmin(e.nl || 4, 4, Mround((laneRight(e) - laneSpan(e)) / 3.4)))));
export const laneMin = (e, wid, s) => (e.sep || e.ys || e.ow ? laneSpan(e, s) : -laneLeft(e, s)) + wid * 0.5 + 0.3;
export const laneOffset = (e, lane, wid = 1.9, s = -1) => {
  // Translate the ordered centres together. If the kerbs are closer,
  // reserve the minimum separation and scale only the extra spacing.
  if (s >= 0 && e.hd?.ln && !e.fitLanes) {
    const L = e.hd.ln, at = L.aligned || L.at, n = L.n, i = Mmax(0,Mmin(lane|0,n-1)), v = at(s,i);
    if (v != null) {
      const first = i ? at(s,0) : v, last = i < n-1 ? at(s,n-1) : v;
      const step = 2.4, reserve = step*(n-1);
      // Use a common 1.9 m car to place both directions, with the same
      // 30 cm kerb allowance used to clamp the moving traffic. Account
      // for wider bodies without shifting the divider for narrow ones.
      const facing = typeof L.facing?.at === 'function' ? L.facing : null;
      const width = facing ? Mmax(1.9, wid) : wid;
      const margin = facing ? .3 : .06;
      const left = laneMin(e,width,s) - (.3-margin), right = laneRight(e,s)-width*.5-margin;
      // On narrow one-way lanes (up to 3 m each), leave up to one kerb
      // sample of clearance (0.06 + 0.44 m) while preserving the 2.4 m spacing.
      const pad = e.ow && !e.sep && n > 1 && e.w <= 3*n ? Mmin(.44, Mmax(0, (right-left-reserve)*.5)) : 0;
      const hi = right-pad;
      // The opposite right kerb is filtered for driveways, unlike the
      // left sample. Both directions then follow the same drawn axis.
      const back = L.otherKerb?.();
      let axis = 0;
      if (back && e.crA) {
        const own = right+width*.5+margin, other = curbAt(back,e,e.L-s);
        // Extra pavement at a junction or driveway can move just one
        // kerb out. The nearer kerb must also support a sideways shift.
        const limit = Mmin(.75, Mmax(.25, e.w*.5-Mmin(own,other)));
        let shift = own-other;
        // Filtering can flatten the outside kerb of a bend. Accept
        // only the width missing from the mesh plus one 0.5 m sample.
        const room = e.hdDivider && 4*e.hdDivider+1.5-own-other;
        if (room > 0) {
          if (e.crRaw) shift += Mmin(room, Mmax(0, curbAt(e.crRaw,e,s)-own));
          const raw = L.otherKerb(true);
          if (raw) shift -= Mmin(room, Mmax(0, curbAt(raw,e,e.L-s)-other));
        }
        axis = Mmax(-limit, Mmin(limit, shift*.5));
      }
      let lo = left+pad;
      if (facing) {
        // Reserve one gap at the divider. If the drawn road lacks room
        // for all surveyed lanes, taper the outer lanes into one another
        // as in the unsurveyed case, sharing space in both directions.
        const outer = n + facing.n - 2;
        // Keep a 2.5 m bus at either kerb and 10 cm between buses
        // where they fit. Do not squeeze cars together on narrower roads.
        const extra = Mmax(0, Mmin(2.5-width, hi-lo-outer*step-2.6))*.5;
        lo += extra;
        const gap = Mmax(step, Mmin(2.6, hi-lo-outer*step));
        const room = Mmax(0, hi-lo-gap);
        if (outer && room < outer*step) return Mmin(hi, hi-room*(n-1)/outer+i*step);
        // Slide the divider between the inner tracks just far enough
        // for both sets of lanes to fit between the kerbs.
        const opposite = facing.at(e.L-s, 0);
        const across = lo + gap + step * (facing.n-1);
        lo = Mmax(lo, Mmin(hi-reserve, Mmax(across, (first-opposite+gap)*.5 + axis)));
      }
      if (last-first <= hi-lo) {
        const centre = v + Mmax(lo-first,Mmin(axis,hi-last));
        if (!L.estimatedMedian || !e.hdDivider) return centre;
        // Reserve half a bus plus 30 cm outside the white line and
        // 15 cm inside. Keep the opposing clearance and the kerb limit.
        return i ? Mmax(centre, Mmin(hi, axis+e.hdDivider+1.55)) :
          Mmax(lo, Mmin(centre, axis+Mmax(1.55,e.hdDivider-1.4)));
      }
      if (hi-lo <= reserve + 1e-6) return .5*(lo+hi) + (i-.5*(n-1))*step;
      return lo+i*step + (v-first-i*step)*(hi-lo-reserve)/(last-first-reserve);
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
  // The centre sample already includes the one-way and slip limits.
  // Only the kerb varies over these 10 m unless the approach tapers.
  let b = right;
  if (s >= 0) {
    if (e.taperEnd && !e.forkEnd) b = Mmin(laneRight(e, Mmax(0, s - 5)), right, laneRight(e, s + 5));
    else if (e.crA) b = Mmin(curbAt(e.crA, e, Mmax(0, s - 5)), right, curbAt(e.crA, e, s + 5));
  }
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
