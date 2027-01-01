#!/usr/bin/env node
// 부산광역시 마을버스: 구와 군이 공개한 기점, 경유지, 종점을 길로 이어 정류장을 채웠다(추정). 첫차, 막차, 배차는 구 자료에 있는 것만 실제다.
// 북구는 갈 때와 올 때의 경유 정류장이 거의 다 적혀 있다. 경유지 자료가 없는 구(해운대, 남구, 사하, 동래, 사상, 연제, 수영, 동구, 중구)는 넣지 못했다.
// 먼저: node scripts/bus/get.mjs 15006063 3070497 15053836 3078955 15006179 3078637 15053333 15129754
import { clean, hhmm, key, minutes, nationalStops, readRaw, writeCity } from '../lib.mjs';
import { fill, roadGraph } from '../path.mjs';
import { along, clock, noRepeat, resolve, source } from './_gyeongnam.mjs';

const box = [34.98, 128.76, 35.42, 129.32], list = nationalStops().filter(s => s.lat > box[0] && s.lat < box[2] && s.lon > box[1] && s.lon < box[3] && /^(부산|경상남도 (김해|창원|양산)|울산|창원)/.test(s.city)), graph = roadGraph(box);
const nums = v => (String(v).match(/\d+(\.\d+)?/g) || []).map(Number), mid = v => { const n = nums(v); return n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0; };
const cut = v => clean(v).split(/⇒|-|,|~/).map(clean).filter(Boolean), all = [];
const add = (gu, no, ends, via, o) => all.push({ gu, no: gu + clean(no).replace(/^[가-힣]+\s*/, '').replace(/\(.*\)/, ''), names: [ends[0], ...via, ends[1]].flatMap(v => clean(v).split(/, ?/)[0]).filter(Boolean), ...o });
for (const r of readRaw('15006063')) add('강서구', r['노선번호'], [r['기점'], r['종점']], cut(r['경유']), { a: r['첫차'], b: r['막차'], gap: mid(r['배차간격']), rest: mid(r['배차간격(주말)']), km: mid(r['운행거리']) });
for (const r of readRaw('3070497')) add('금정구', r['노선'], [r['운행구간(기점)'], r['운행구간(종점)']], cut(r['운행구간(경유지)']), {});
for (const r of readRaw('15053836')) add('기장군', r['노선번호'], [r['기점'], r['종점']], cut(r['경유']), { a: r['첫차'], b: r['막차'], gap: mid(r['배차간격']), rest: mid(r['배차간격 주말']), km: nums(r['운행거리'])[0] });
for (const r of readRaw('3078955')) if (!/휴업/.test(r['노선번호'])) add('부산진구', r['노선번호'], [r['기점'], r['종점']], cut(r['경유']), { gap: mid(r['배차간격']), rest: mid(r['배차간격(공휴일_주말)']), km: mid(r['운행거리']) });
for (const r of readRaw('15006179')) all.push({ gu: '북구', no: clean(r['노선번호']), names: cut(r['경유지(기점출발)']), back: cut(r['경유지(종점출발)']), gap: mid(r['배차간격']), rest: mid(r['배차간격']) });
for (const r of readRaw('3078637')) add('서구', r['노선번호'], [r['기점'], r['종점']], cut(r['경유']).slice(0, 1), { a: r['첫차시간'], b: r['막차시간'], gap: mid(r['배차간격(평일)']), rest: mid(r['배차간격(공휴일 주말)']), km: nums(r['운행거리'])[0] });
for (const r of readRaw('15053333')) { const v = cut(r['운행구간']); add('영도구', r['노선번호'], [v[0], v.at(-1)], v.slice(1, -1), { a: r['첫차'], b: r['막차'], gap: mid(r['배차간격(분)']), rest: mid(r['배차간격(분)']), km: mid(r['운행거리(km)']) }); }
// 구 자료의 이름 → 정류장 이름
const SAY = { 외양포: '외양포마을', 용원: '용원', 천성IC: '천성IC 동중', 평강하리: '울만신평.하리', '녹산주민문화회관 앞': '녹산주민문화회관', 지사산단: '매일정기', 명호중고: '명호중고등학교', 에코델타: '국회부산도서관', 신호부영5차: '신호부영5차아파트', 성산1구: '성산', 모라주공: '모라주공아파트', 부산외대: '부산외국어대학교', '부산외대 건학관': '부산외국어대학교건학관', 부산외대캠퍼스: '부산외국어대학교', 선동상현마을: '선동.상현마을', '중리(두구동)': '중리.공덕초등학교', '임기(두구동)': '임기마을', '기장고(차고지)입구': '기장고등학교', 기장중: '기장중학교', 신리: '신리마을', '반송 보경사': '보경사', 문화그린아파트: '문화그린맨션', '부산여자대학교 도서관': '부산여자대학교도서관', 동의과학대학교: '동의과학대', 연산이마트: '이마트연제점', '동의대학교 본관': '동의대본관', 가야1치안센터: '가야1동', 한효아파트: '한효아파트', 청구화인아파트: '화인아파트104동', '대우아파트(원당골)': '원당골', '롯데백화점(서면역)': '서면역.롯데호텔백화점', '대한수산(출퇴근시 수산가공선진화단지)': '대한수산', 유림아파트: '미광아파트', '와여마을(기장시장)': '와여마을', '명례산단': '명례산업단지' };
const say = v => SAY[v] || v.replace(/^\(구\)/, '구.'), routes = [], none = [], seen = new Map();
for (const q of all) {
  const miss = [], via = resolve(q.names.map(say), list, { cap: 5000, miss }), o = along(fill, graph, list, via, !q.back); if (!o || o.stops.length < 5) { none.push(q.no); continue; }
  let S = o.stops, turn = o.turn, km = o.km;
  if (q.back) { const b = along(fill, graph, list, resolve(q.back.map(say), list, { cap: 5000 }), false); if (!b) { none.push(q.no); continue; } turn = S.length - 1; S = noRepeat([...S, ...b.stops]); km += b.km; }
  const off = q.km ? km / q.km : 0; if (off && (off < .5 || off > 1.6)) { none.push(`${q.no}(이은 길 ${km} km, 공식 ${q.km} km)`); continue; }
  const est = ['stops'], a = hhmm(q.a) || (est.push('hours'), '06:00'), b = hhmm(q.b) || '22:00', z = minutes(b) < 180 ? minutes(b) + 1440 : minutes(b), n = g => g ? Math.max(1, Math.round((z - minutes(a)) / g) + 1) : 20; est.push('runs');
  const id = q.no + (seen.has(q.no) ? '-' + seen.get(q.no) : ''); seen.set(q.no, (seen.get(q.no) || 1) + 1);
  if (routes.some(r => r.no === q.no && r.stops.length === S.length && r.stops.every((s, i) => s.id === S[i].id))) continue; // 두 회사가 나눠 다니는 같은 노선
  const wd = [a, clock(z), n(q.gap)], we = [a, clock(z), n(q.rest)];
  routes.push({ id, no: q.no, kind: 'village', from: S[0].name, to: S[turn].name, turn, stops: S, wd, sat: we, sun: we, est });
  console.log(q.no, km.toFixed(1), 'km', q.km ? '공식 ' + q.km : '', '정류장', S.length, miss.length ? '못 찾음 ' + miss.join('/') : '');
}
const D = '기점, 경유지, 종점, 배차';
writeCity('gyeongnam', 'busan-village', { city: '부산광역시', routes, sources: [
  source(15006063, '부산광역시 강서구_마을버스 운행정보', '2026-12-03', D + ', 첫차와 막차'), source(3070497, '부산광역시 금정구_마을버스 운행현황', '2026-01-15', '기점, 경유지, 종점'), source(15053836, '부산광역시 기장군_마을버스 운행 현황', '2026-09-03', D + ', 첫차와 막차'), source(3078955, '부산광역시 부산진구_마을버스 운행 현황', '2026-12-11', D),
  source(15006179, '부산광역시 북구_마을버스운행현황', '2026-12-17', '갈 때와 올 때의 경유 정류장, 배차'), source(3078637, '부산광역시 서구_마을버스 운행 현황', '2025-12-15', D + ', 첫차와 막차'), source(15053333, '부산광역시 영도구 마을버스 노선현황', '2026-02-20', D + ', 첫차와 막차'), source(15067528, '국토교통부_전국 버스정류장 위치정보', '2026-11-09', '정류장 위치. 경유지 사이의 정류장은 길을 따라 채운 추정')] });
console.log('넣지 않은 노선', none.join(', '));
