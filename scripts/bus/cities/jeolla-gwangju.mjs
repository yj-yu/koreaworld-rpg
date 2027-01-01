#!/usr/bin/env node
// 광주: 시가 공개한 2025년 11월 운행시간표(평일, 토요일과 공휴일)의 모든 출발 시각 + OSM에 그려진 정류장 차례. OSM에 없는 노선은 두 끝을 길로 이어 채운다(추정)
// 먼저: node scripts/bus/get.mjs 15055903 15055904; node scripts/bus/cities/jeolla-osm.mjs
import { key } from '../lib.mjs';
import { NATIONAL, OSM, SRC, boxOf, cellTime, filler, named, osmRoutes, region, roundTrip, times, xlsx, save } from './jeolla-lib.mjs';

const city = /^전남광주통합특별시( 나주시| 담양군| 장성군| 화순군)?$|담양군|화순군/;
// OSM에 차례가 없는 노선의 지나는 곳. 시간표의 방향 이름과 한전KDN 노선 정보(15038335)의 기점, 종점
const VIA = {
  송정19: '장등동 롯데백화점 광주송정역 도산동', 첨단22: '첨단2동행정복지센터 광주종합버스터미널 서광주역', 첨단23: '첨단3지구힐스테이트 살레시오고입구 장등동', 일곡28: '살레시오고 매월동', 운림35: '무등산국립공원 대인광장(서) 장등동', 첨단40: '도산동 첨단2동행정복지센터',
  지원45: '도산동 상무지구 월남동', 운림50: '세하동 무등산국립공원', 운림51: '첨단2동행정복지센터 광주기아챔피언스필드 무등산국립공원', 지원52: '그린파크 내남', '지원52-1': '소태역 용연동', 운림54: '매곡대화아파트 무등산국립공원', 금남55: '장등동 덕남마을입구',
  금남57: '살레시오고 조선대', 금남58: '동림삼익 문화전당역', 금남59: '매월동 덕남', 매월61: '칠석 조선대해오름관', 상무62: '상무지구 상무역', 상무63: '상무지구 광주시립요양병원', 대촌70: '승촌 롯데백화점', 대촌71: '구소 양동시장',
  송암73: '도산동 서광주역', 송암74: '송암산단입구 장등동', 진월75: '송암산단입구 서광주역 도산동', 봉선76: '송암산단입구 노대 무등산국립공원', 진월77: '세하동 서광주역 노대', 진월78: '광주김치타운입구 이동', 진월79: '도동 천교', 문흥80: '장등동 충장로5가입구',
  두암81: '장등동 각화초교', 용봉83: '비엔날레전시관 금호중앙여고', 용전84: '송강정 양동시장', 용전85: '용전 금호중앙여고', 용전86: '효령노인복지타운 장등동', 석곡87: '조선대 충장사(남) 청풍수련장', 임곡90: '원임곡 두산테크팩', 임곡91: '와산 첨단과학산업단지',
  첨단92: '흑석사거리 첨단2동행정복지센터', 송정93: '도산동 연산동', 첨단95: '첨단2동행정복지센터 광주종합버스터미널', 송정96: '용봉마을 송학', 송정97: '공항 광암', 송정99: '용봉마을 광주송정역', 송정100: '광주송정역 평동역', 선운101: '진흥고 송산유원지',
  지원152: '전대치과병원 도웅리1구', 대촌170: '도래 대인광장', 대촌171: '도래 대인광장', 진월177: '도곡온천 양동시장', 두암181: '대덕 서방사거리', 용전184: '수북 동부소방서', 충효187: '연천 장등동', 충효188: '석저마을 두암주공아파트', 첨단192: '금호중앙여고 첨단과학산업단지 남면사무소 마산',
  첨단193: '남면사무소 살레시오고', 송정197: '삼서면사무소 도산동', 228: '화순전남대병원 양동시장역(남) 코오롱하늘채후문', 대촌270: '구소 매월동', 임곡290: '도산동 와산', 송정296: '동림마을 도산동', 419: '살레시오고 조선대', '1187-1': '덕흥동 충장사(남)',
};
const T = new Map(); // 노선 → { wd: [방향마다 시각], hol: [...], head: [방향 이름] }
for (const [pk, day] of [['15055903', 'wd'], ['15055904', 'hol']]) for (const { title, rows } of xlsx(pk)) {
  const no = title.replace(/\(.*/, ''), h = rows.findIndex(r => r.some(c => /^회수/.test(c))); if (h < 0) { console.log('머리글이 없는 시트', title); continue; }
  const o = T.get(no) || {}, at = [], names = []; let k = -1;
  rows[h].forEach((c, j) => { if (/^회수/.test(c)) k = 0; else if (c && !/비고|경유/.test(c)) { at[j] = k; names[k++] = String(c); } });
  const L = o[day] ||= []; o.head ||= names;
  for (const r of rows.slice(h + 1)) r.forEach((c, j) => { if (at[j] == null || at[j] < 0) return; const t = cellTime(c) || (Number.isInteger(c) && c >= 500 && c < 2400 ? cellTime(`${Math.floor(c / 100)}:${String(c % 100).padStart(2, '0')}`) : null); if (t) (L[at[j]] ||= []).push(t); });
  T.set(no, o);
}
const osm = new Map(); for (const r of osmRoutes()) if (/광주광역시/.test(r.network)) { const k = r.ref.replace(/^순환01.$/, '순환01'); if (!osm.has(k)) osm.set(k, []); osm.get(k).push(r); }
const go = filler(boxOf(region().filter(s => city.test(s.city) && s.lat > 34.97 && s.lat < 35.36 && s.lon > 126.6))), routes = [], lost = [];
const pick = (o, i) => { const f = d => times(o[d]?.[i] || []); const wd = f('wd'), hol = f('hol'); return wd.length && { wd, sat: hol.length ? hol : ['06:00', '06:00', 0], sun: hol.length ? hol : ['06:00', '06:00', 0] }; };
for (const [no, o] of T) {
  const kind = /^순환/.test(no) ? 'loop' : /^(좌석|1187|518|419|228)/.test(no) ? 'express' : /^진월07$|^첨단09$/.test(no) ? 'express' : 'city', R = osm.get(no);
  if (R) {
    // 시간표의 방향 이름과 맞는 쪽부터: "증심사 방향"은 종점, "A→B"와 "첨단"은 기점
    const hit = (h, r) => { const q = String(h || '').split(/→|->/), n = key(q[0]).replace(/방향|방면|\d.*$/g, '').slice(0, 3), e = /방향|방면/.test(h) ? r.to + r.stops.at(-1).name : r.from + r.stops[0].name; return n && key(e).includes(n) ? 1 : 0; };
    if (R.length > 1 && hit(o.head[0], R[1]) + hit(o.head[1], R[0]) > hit(o.head[0], R[0]) + hit(o.head[1], R[1])) R.reverse();
    R.slice(0, 2).forEach((r, i) => { const t = pick(o, i) || pick(o, 0); if (t) routes.push({ id: no + '-' + (i + 1), no, kind, from: r.stops[0].name, to: r.stops.at(-1).name, stops: r.stops, ...t }); });
    continue;
  }
  const V = VIA[no]?.split(' ').reduce((a, n) => [...a, named(n, city, a.at(-1), 40e3)], []);
  if (!V || V.some(s => !s) || !o.wd) { lost.push(no + (V ? ' ' + VIA[no] : '')); continue; }
  const base = { no, kind, est: ['stops'] }, two = o.wd.length > 1 && o.wd[1]?.length > 1;
  if (!two) { const f = roundTrip(go, V); routes.push({ id: no, ...base, from: V[0].name, to: V.at(-1).name, turn: f.turn, stops: f.stops, ...pick(o, 0) }); continue; }
  const h = key(o.head[0]).replace(/출발.*/, ''), first = /방향|방면/.test(h) !== h.includes(key(V[0].name).replace(/\(.*/, '').slice(0, 3)) ? V : [...V].reverse();
  [first, [...first].reverse()].forEach((v, i) => { const f = go(v); if (f.miss) lost.push(no + ' 길 없음'); routes.push({ id: no + '-' + (i + 1), ...base, from: v[0].name, to: v.at(-1).name, stops: f.stops, ...pick(o, i) }); });
}
// 광산구 마을버스: 횟수는 구 자료(3081449), 700번 차례는 OSM
for (const [i, r] of (osm.get('마을700') || []).entries()) routes.push({ id: '마을700-' + (i + 1), no: '700', kind: 'village', from: r.stops[0].name, to: r.stops.at(-1).name, stops: r.stops, wd: ['05:38', '22:15', 50], sat: ['05:38', '22:15', 32], sun: ['05:38', '22:15', 32] });
const v720 = ['응암공원', '신창동우체국', '수완지구'].map(n => named(n, city)), f720 = roundTrip(go, v720); routes.push({ id: '마을720', no: '720', kind: 'village', from: v720[0].name, to: v720.at(-1).name, turn: f720.turn, stops: f720.stops, wd: ['05:40', '22:00', 63], sat: ['05:40', '22:00', 46], sun: ['05:40', '22:00', 15], est: ['stops'] });
save('gwangju', { city: '광주', sources: [OSM, NATIONAL, SRC(15055903, '전남광주통합특별시_시내버스운행시간표(평일)', '2025-11-10', '평일 출발 시각'), SRC(15055904, '전남광주통합특별시_시내버스운행시간표(공휴일)', '2025-11-10', '토요일과 공휴일 출발 시각'), SRC(15038335, '한전KDN(주)_광주시 버스 노선 정보', '2020-04-10', '기점과 종점, 마을버스 첫차와 막차'), SRC(3081449, '전남광주통합특별시 광산구_마을버스운행현황', '2026-05-08', '마을버스 하루 횟수')], routes });
console.log('OSM 차례', routes.filter(r => !r.est).length, '추정', routes.filter(r => r.est).length, '빠짐', lost, 'OSM에만', [...osm.keys()].filter(k => !T.has(k)));
