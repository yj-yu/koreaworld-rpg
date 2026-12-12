// 지방 버스 타기 칸 (DOM 없음, node 테스트 가능): 광역시에서 시내버스를 타면(B 키, traffic.riding) 노선 차례(planRegionalBuses seq)를 따라
// 다음 정류장 NEXT_N 곳과 남은 거리, 그리고 교통카드를 찍은 작은 '요금 냄' 도장. 정류장 이름은 정류장 자료(public/korea/bs_*.json, 노선 계획이
// 가장자리에 붙인 e.sn)를 placeName 으로 줄인 일반 지명(앞,건너편 같은 위치 말과 상호 같은 말은 뺌), 못 줄이면 그 이름이 가리키는 종류(STOP_KIND),
// 그래도 없으면 '정류장'(실제 정류장 이름 약 9만 개 가운데 약 35%: 신촌,새터 같은 맨 마을 이름은 두 글자 상호와 가르기 어려워 그대로 둠).
// 요금은 게임 요금(phone.json fare.bus 와 같은 값), 돈은 빼지 않음(버스 타기는 지금처럼 공짜, 도장만). 노선은 추정 노선(실제 노선 아님)
import { placeName } from '../traffic-ext/regional.js';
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
// r: traffic.riding 의 { seq, i, e, s, loop }: 노선 가장자리 차례, 지금 가장자리의 차례 번호, 지금 가장자리, 가장자리 위 거리(m), 끝 다음 이어질 차례
// 돌려줌: [{ name, d }] 앞으로 설 정류장(지금 가장자리에서 이미 지난 정류장은 빼고, 끝까지 가면 loop 부터 다시).
// 이미 보인 이름과 같은 정류장은 건너뜀(일반 말 '공공시설' 이 두 줄 잇따라 보였음, gpu-a shots-1213-l): 서로 다른 이름 n 곳
export function nextStops(r, n = NEXT_N) {
  const S = r?.seq;
  if (!Array.isArray(S) || !S.length || !r.e) return [];
  let i = S[r.i] === r.e ? r.i : S.indexOf(r.e);
  if (i < 0) return [];
  const out = [], seen = new Set(), names = new Set(), s0 = Number(r.s) || 0;
  let acc = -s0;
  for (let k = 0; k <= S.length && out.length < n; k++) {
    const e = S[i];
    // 지금 가장자리의 정류장은 아직 앞에 있을 때만(2 m 넘게 남음)
    if (e && e.stopS >= 0 && e.sn && !(k === 0 && e.stopS <= s0 + 2) && !seen.has(e)) { seen.add(e); const name = stopName(e.sn); if (!names.has(name)) { names.add(name); out.push({ name, d: Math.max(0, Math.round(acc + e.stopS)) }); } }
    acc += e?.L || 0;
    i = i + 1 < S.length ? i + 1 : (r.loop | 0);
  }
  return out;
}

// 탈 때마다 한 번 교통카드 도장: saved.busFare = { 도시: 찍은 횟수 }. riding 이 없다가 생기거나 노선이 바뀌면 새로 탄 것
export function createBusRide(saved) {
  if (!saved.busFare || typeof saved.busFare !== 'object' || Array.isArray(saved.busFare)) saved.busFare = {};
  const S = saved.busFare;
  let ride = null;
  // 돌려줌: { boarded, ride } boarded 는 이번에 새로 탐(도장)
  function step(riding, cityId, now = Date.now()) {
    if (!riding || !BUS_CITIES.includes(cityId)) { ride = null; return { boarded: false, ride: null }; }
    const no = riding.showNo ?? riding.lineNo ?? '';
    if (ride && ride.city === cityId && ride.no === no) return { boarded: false, ride };
    S[cityId] = (Number.isInteger(S[cityId]) && S[cityId] > 0 ? S[cityId] : 0) + 1;
    ride = { city: cityId, no, name: riding.showName ?? riding.lineName ?? '', t: now, fare: BUS_FARE };
    return { boarded: true, ride };
  }
  const taps = city => (Number.isInteger(S[city]) ? S[city] : 0);
  return { step, taps, get ride() { return ride; } };
}

// 화면 칸: 제목, 다음 정류장 줄, 교통카드 도장(글은 따로 감싸 영어 화면 문장 번역이 맞게)
export function rideCard(ride, stops, city) {
  return {
    title: `🚌 ${ride.no}번 시내버스`,
    sub: ride.name,
    stops: stops.map((s, k) => ({ icon: k ? '⚪' : '🔵', name: s.name, d: s.d })),
    stamp: `💳 교통카드 찍음 ${BUS_FARE.toLocaleString()}원`,
    city,
  };
}
