// 지방 버스 타기 칸 (DOM 없음, node 테스트 가능): 지방 도시에서 시내버스를 타면(B 키, traffic.riding) 노선 차례(planRegionalBuses seq)를 따라
// 다음 정류장 NEXT_N 곳과 남은 거리, 그리고 교통카드를 찍은 작은 '요금 냄' 도장. 정류장 이름은 정류장 자료(public/korea/bs_*.json, 노선 계획이
// 가장자리에 붙인 e.sn)를 placeName 으로 줄인 일반 지명(앞,건너편 같은 위치 말과 상호 같은 말은 뺌), 못 줄이면 그 이름이 가리키는 종류(STOP_KIND),
// 그래도 없으면 '정류장'(실제 정류장 이름 약 9만 개 가운데 약 35%: 신촌,새터 같은 맨 마을 이름은 두 글자 상호와 가르기 어려워 그대로 둠).
// 요금은 게임 요금(phone.json fare.bus 와 같은 값), 돈은 빼지 않음(버스 타기는 지금처럼 공짜, 도장만). 노선은 추정 노선(실제 노선 아님)
import { placeName } from '../traffic-ext/bus-stop-name.js';
export const NEXT_N = 3, BUS_FARE = 1500, BUS_CITIES = ['부산', '대구', '인천', '광주', '대전', '울산'];

// 지명으로 못 줄이는 이름(아파트, 마트, 회사 이름 등)은 상호를 보이지 않고 그 이름이 가리키는 종류로: '아파트 단지', '쇼핑센터' 같은 일반 말
export const STOP_KIND = [
  [/아파트|빌라|빌리지|단지|타운|자이|푸르지오|래미안|아이파크|힐스테이트|e편한세상|수자인|하늘채|오피스텔|아너스빌|로하스|라온빌|맨션|주공/, '아파트 단지'],
  [/마트|홈플러스|백화점|아울렛|쇼핑|상가|프라자|플라자/, '쇼핑센터'],
  [/농협|금고|은행|신협|축협|수협/, '금융기관'],
  [/공장|산업|공업|철강|물류|\(주\)|주식회사|전자|모빌리티|주류|푸드|출고장/, '공장 지대'],
  [/교회|성당/, '교회'],
  [/호텔|모텔/, '숙박 시설'],
  [/병원|의원|보건/, '병원'],
  [/학교|초교|중교|고교|대학/, '학교'],
  [/부대|훈련장/, '군부대'],
  [/터널/, '터널'],
  [/아트|회관|센터|기술원|공사|공단|쉼터/, '공공시설'],
];
export const stopName = raw => placeName(raw) || STOP_KIND.find(([re]) => re.test(String(raw || '')))?.[1] || '정류장';
// A route can visit A, B, then a different platform named A. Check every
// intervening mapped call against the announcement so a missing road or a
// stale distance cannot shift the exit to a different visit.
// On a village loop, the road can also be traversed without a call.
// Older ride snapshots only carry a set of stopping edges.
function callsHere(calls, edge, index) {
  if (!calls) return true;
  if (!calls || !calls.get) return calls.has(edge);
  let call = calls.get(edge);
  if (!Number.isInteger(call?.k)) return calls.has(edge);
  while (call && call.k < index) call = call.nextVisit;
  return call?.k === index;
}

function announcedRepeat(r, out, edge, index, distance) {
  if (!r.ahead || !r.calls?.get || r.coach || edge.dead) return false;
  const now = r.ahead[out.length];
  let next = r.calls.get(edge);
  if (now?.name !== edge.sn || now.d !== distance || !next || next.via || next.k !== index) return false;
  for (let j = out.length - 1; j >= 0; j--) {
    const stop = out[j], announced = r.ahead[j], call = r.calls.get(stop.edge);
    if (announced?.name !== stop.name || announced.d !== stop.d || distance <= stop.d ||
        stop.edge.dead || !call || call.via || !(call.k < next.k) || r.seq[call.k] !== stop.edge ||
        !Number.isInteger(call.i) || next.i !== call.i + 1) return false;
    if (stop.name === edge.sn) return true;
    next = call;
    distance = stop.d;
  }
  return false;
}

// A loop can cross a platform road before serving it. Follow the same
// linked visits as bus-service, without building a second stop index.
function serves(calls, edge, index) {
  if (!calls) return true;
  if (!calls.get) return calls.has(edge);
  let call = calls.get(edge);
  if (!call || call.k == null) return !!call;
  while (call.k < index && call.nextVisit) call = call.nextVisit;
  return call.k === index;
}

// r: traffic.riding 의 { seq, calls, i, e, s, loop }: 노선 가장자리 차례, 지금 가장자리의 차례 번호, 지금 가장자리, 가장자리 위 거리(m), 끝 다음 이어질 차례(-1: 끝이 종점).
// calls: 실제 노선이면 이 노선이 서는 길들. 다른 노선만 서는 정류장은 그냥 지나간다.
// ahead: 실제 노선이면 bus-service.js가 센 앞 정류장들(길이 아직 안 온 먼 곳까지)
// 돌려줌: [{ name, d }] 앞으로 설 정류장(지금 가장자리에서 이미 지난 정류장은 빼고, 끝까지 가면 loop 부터 다시).
// 이미 보인 이름과 같은 정류장은 건너뜀(일반 말 '공공시설' 이 두 줄 잇따라 보였음, gpu-a shots-1213-l): 서로 다른 이름 n 곳
export function nextStops(r, n = NEXT_N, withRoute = false) {
  const S = r?.seq;
  if (r?.ahead && !withRoute) return r.ahead.slice(0, n);
  if (!Array.isArray(S) || !S.length || !r.e) return [];
  let i = S[r.i] === r.e ? r.i : S.indexOf(r.e);
  if (i < 0) return [];
  const out = [], s0 = Number(r.s) || 0;
  // The assisted-exit list already holds both keys for its three stops.
  // Only skipped platforms need separate tracking on that path.
  const compact = withRoute && n <= NEXT_N;
  const names = compact ? null : new Set();
  let seen = compact ? null : new Set();
  let acc = -s0;
  for (let k = 0; k <= S.length && out.length < n; k++) {
    const e = S[i];
    // 지금 가장자리의 정류장은 아직 앞에 있을 때만(2 m 넘게 남음)
    if (e && e.stopS >= 0 && e.sn && !(k === 0 && e.stopS <= s0 + 2) &&
        !seen?.has(e) && serves(r.calls, e, i)) {
      const name = r.calls ? e.sn : stopName(e.sn);
      let repeated = names?.has(name), visited = false;
      if (compact) {
        for (let j = 0; j < out.length; j++) {
          if (out[j].edge === e) { visited = true; break; }
          if (out[j].name === name) repeated = true;
        }
      }
      if (!visited) {
        const d = Math.max(0, Math.round(acc + e.stopS));
        if (!repeated || (withRoute && announcedRepeat(r, out, e, i, d))) {
          names?.add(name);
          out.push(withRoute ? { name, d, edge:e, at:e.stopS, raw:e.sn, index:i, loop:Number.isInteger(r.loop) ? r.loop : null } : { name, d });
        } else if (!seen) seen = new Set();
        seen?.add(e);
      }
    }
    acc += e?.L || 0;
    if (++i >= S.length) { if (r.loop < 0) break; i = r.loop | 0; }
  }
  return out;
}

// 탄 버스의 다음 정류장: 지금 가장자리에서 버스가 고른 다음 가장자리, 그 뒤는 가장 곧게 이어지는 길을 따라 3 km 안 (서울 버스는 노선 차례가 없어 추정).
//   지방 노선(seq)이 있으면 그 차례대로, 남은 정류장 수는 노선 끝까지
export function aheadStop(rd, tr) {
  const ag = tr?.busTrip?.bus, E = tr?.graph?.edges, N = tr?.graph?.nodes, s0 = +rd.s || 0;
  let e = rd.e, acc = -s0;
  for (let k = 0; e && k < 16 && acc < 3000; k++) {
    if (e.stopS >= 0 && e.sn && !(k === 0 && e.stopS <= s0 + 2)) return { name: e.sn, d: Math.max(0, Math.round(acc + e.stopS)) };
    acc += e.L || 0;
    let nx = k === 0 && ag?.nf === e ? ag.nx : null;
    if (!nx) { let bd = -2; for (const id of N?.[e.v]?.[3] || []) { const o = E?.[id]; if (!o || o.v === e.u) continue; const c = o.dx0 * e.dx1 + o.dz0 * e.dz1; if (c > bd) { bd = c; nx = o; } } }
    e = nx;
  }
  return null;
}

// Seoul buses choose streets as they go, with no stable future stop list.
// Count actual door calls on this ride. Never turn a missed call into a
// request for some later stop, even after a suspended tab resumes.
export function nextCallState(seat, r, trip) {
  const b = trip?.bus;
  if (!b?.active || seat.ride !== trip || b.spawnN !== trip.spawn || b.off || b.respawn ||
      !r?.e || r.e !== b.edge || r.e.dead || r.e.kr || r.seq || !Number.isInteger(seat.atStop)) return 'lost';
  if (trip.stops === seat.atStop) return 'waiting';
  if (trip.stops === seat.atStop + 1 && b.doorAt != null && b.motion[2] > 0 &&
      Math.abs(b.motion[1]) < .3 && r.e.stopS > 0 && Math.abs(r.s - r.e.stopS) <= 2) return 'open';
  return 'lost';
}

// Emit one stable arrival identity for the active physical visit.  A loop may
// pass the same named stop more than once; the route index and the original
// stop label are therefore part of the key.  The UI uses this event to update
// the durable trip checkpoint without treating every 500 ms poll as a new
// arrival.
export function busArrivalEvent(r, trip) {
  const bus = trip?.bus;
  if (!bus?.active || !r?.seq || !r.e || r.e.dead || bus.edge !== r.e ||
      !Number.isInteger(r.i) || r.seq[r.i] !== r.e || r.e.stopS < 0 ||
      Math.abs((Number(r.s) || 0) - r.e.stopS) > 2 || bus.doorAt == null ||
      !(bus.motion?.[2] > 0) || Math.abs(bus.motion?.[1] || 0) >= .3) return null;
  const index = r.i;
  return {
    key: `${Number.isInteger(r.loop) ? r.loop : -1}:${index}:${r.e.sn ?? ''}:${r.e.stopS}`,
    index,
    name: r.e.sn ?? '',
    raw: r.e.sn ?? null,
    at: r.e.stopS,
    loop: Number.isInteger(r.loop) ? r.loop : -1,
  };
}

// Regional streaming retires every edge, including unchanged streets.
// Accept a replacement only for a retired edge with the very same
// directed geometry, width, original stop label and distance along it.
// Never match by a display name, route number or recycled edge index.
function sameKerb(stop, edge) {
  const old = stop.edge;
  if (!edge || edge.dead || edge.stopS !== stop.at || edge.sn !== stop.raw) return false;
  if (old === edge) return true;
  if (!old.dead || !old.kr || !edge.kr || old.w !== edge.w || old.c !== edge.c ||
      !old.pts || old.pts.length < 4 || old.pts.length !== edge.pts?.length) return false;
  for (let i = 0; i < old.pts.length; i++) if (old.pts[i] !== edge.pts[i]) return false;
  return true;
}

// Only an explicit request on this ride can lead to an automatic exit.
// nextStops drops the current stop 2 m early, before the doors actually open.
export function dropState(stop, r, trip, ahead) {
  const bus = trip?.bus;
  if (!bus?.active || bus.spawnN !== trip.spawn || bus.off || bus.respawn ||
      !r?.seq || r.e?.dead || stop.edge.stopS !== stop.at || stop.edge.sn !== stop.raw ||
      bus.edge !== r.e) return 'lost';
  if (Number.isInteger(stop.index) && Number.isInteger(r.i) && r.i !== stop.index && !stop.edge.dead) {
    const expected = r.seq[stop.index];
    if (!sameKerb(stop, expected) || !serves(r.calls, expected, stop.index)) return 'lost';
    const visit = ahead.find(s => s.index === stop.index && sameKerb(stop, s.edge));
    return visit?.d <= 60 ? 'near' : 'waiting';
  }
  if (sameKerb(stop, r.e) && (r.seq[r.i] !== r.e || serves(r.calls, r.e, r.i))) {
    if (r.s > stop.at + 2) return 'lost';
    if (Math.abs(stop.at - r.s) <= 2) {
      if (bus.doorAt != null && bus.motion[2] > 0 && Math.abs(bus.motion[1]) < .3) return 'open';
      return r.s <= stop.at ? 'near' : 'lost';
    }
  }
  const next = ahead.find(s => sameKerb(stop,s.edge));
  if (!next) return 'lost';
  return next.d <= 60 ? 'near' : 'waiting';
}

// 탈 때마다 한 번 교통카드 도장: saved.busFare = { 도시: 찍은 횟수 }. 승차할 때 만든 busTrip을 기준으로 환승과 행정 경계 통과를 구분
export function createBusRide(saved, cityNames = {}) {
  if (!saved.busFare || typeof saved.busFare !== 'object' || Array.isArray(saved.busFare)) saved.busFare = {};
  const S = saved.busFare;
  let ride = null, boardedTrip = null;
  // 돌려줌: { boarded, ride } boarded 는 이번에 새로 탐(도장)
  function step(riding, cityId, now = Date.now(), trip = null) {
    // The traffic snapshot is new on every poll. Only busTrip persists
    // through boundary crossings, route rebuilds and gaps in city coverage.
    const sameTrip = trip && trip === boardedTrip;
    const provincial = cityId && Object.prototype.hasOwnProperty.call(cityNames, cityId) && (riding?.e?.kr || riding?.seq);
    if (!riding || riding.coach || (!sameTrip && !provincial && !BUS_CITIES.includes(cityId))) {
      ride = boardedTrip = null;
      return { boarded: false, ride: null };
    }
    const no = riding.showNo ?? riding.lineNo ?? '';
    const name = riding.showName ?? riding.lineName ?? '';
    if (sameTrip || (!trip && !boardedTrip && ride?.city === cityId && ride?.no === no)) {
      // Refresh corrected route text without tapping again. A new object
      // only on changes lets the card retain focus on moving approaches.
      if (ride.no !== no || ride.name !== name) ride = { ...ride, no, name };
      return { boarded: false, ride };
    }
    boardedTrip = trip;
    S[cityId] = (Number.isInteger(S[cityId]) && S[cityId] > 0 ? S[cityId] : 0) + 1;
    ride = { city: cityId, no, name, t: now, fare: BUS_FARE };
    return { boarded: true, ride };
  }
  const taps = city => (Number.isInteger(S[city]) ? S[city] : 0);
  return { step, taps, get ride() { return ride; } };
}

// 화면 칸: 제목, 다음 정류장 줄, 교통카드 도장(글은 따로 감싸 영어 화면 문장 번역이 맞게)
export const busTitle = no => `🚌 ${no}번 시내버스`;
export function rideCard(ride, stops, city) {
  return {
    title: busTitle(ride.no),
    sub: ride.name,
    stops: stops.map((s, k) => ({ icon: k ? '⚪' : '🔵', name: s.name, d: s.d })),
    stamp: `💳 교통카드 찍음 ${BUS_FARE.toLocaleString()}원`,
    city,
  };
}
