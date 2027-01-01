#!/usr/bin/env node
// 경남 창원시: 첫차, 막차, 횟수는 2025년 11월 시간표. 정류장은 2018년 파일에 노선별로 있으나 차례가 없어 가장 짧은 길로 다시 이었다(추정).
// 그 뒤 생긴 노선과 두 끝이 달라진 노선은 두 끝 사이를 길로 채웠다(추정).
// 먼저: node scripts/bus/get.mjs 15152427 15063982
import { clean, hhmm, key, minutes, nationalStops, readRaw, writeCity } from '../lib.mjs';
import { fill, roadGraph } from '../path.mjs';
import { along, clock, dist, orderSet, resolve, routeNo, source, trim } from './_gyeongnam.mjs';

const box = [35.0, 128.35, 35.42, 128.92], list = nationalStops().filter(s => s.lat > box[0] && s.lat < box[2] && s.lon > box[1] && s.lon < box[3]), cw = list.filter(s => /창원|마산|진해/.test(s.city)), graph = roadGraph(box);
const byName = new Map(); for (const s of cw) byName.set(key(s.name), [...byName.get(key(s.name)) || [], s]);
const old = new Map(); for (const r of readRaw('15063982')) { const n = routeNo(r['노선']); if (!old.has(n)) old.set(n, new Map()); old.get(n).set(r['정류장코드'], clean(r['정류장명'])); }
/** 같은 이름이 여러 곳이면 그 노선의 다른 정류장들과 가까운 곳. 파일의 정류장 번호 수만큼만 쓴다 */
function setOf(no) {
  const names = [...old.get(no)?.values() || []], sure = names.flatMap(n => { const c = byName.get(key(n)); return c && c.every(s => dist(s, c[0]) < 250) ? c : []; }), out = new Set(), cnt = new Map();
  for (const n of names) cnt.set(n, (cnt.get(n) || 0) + 1);
  for (const [n, k] of cnt) { const c = byName.get(key(n)) || [], near = s => sure.length ? Math.min(...sure.map(q => dist(q, s))) : 0; [...c].map(s => [near(s), s]).filter(v => v[0] < 1500).sort((a, b) => a[0] - b[0]).slice(0, Math.max(k, c.length === 2 ? 2 : k)).forEach(v => out.add(v[1])); }
  return [...out];
}
/** 가운데에서 이어지지 않는 딴 동네 무더기를 뺀다: 2.5 km 안으로 이어지는 가장 큰 무더기만 */
function core(S) { const left = new Set(S); let best = []; while (left.size) { const g = [left.values().next().value]; left.delete(g[0]); for (let i = 0; i < g.length; i++) for (const q of left) if (dist(q, g[i]) < 2500) { g.push(q); left.delete(q); } if (g.length > best.length) best = g; } return best; }
// 시간표의 줄임말 → 정류장 이름
const SAY = { "월영A'": '월영아파트', "합성무학A'": '합성동무학아파트', 청솔아: '청솔아파트', 동성아: '대방동성아파트', 우성아: '우성아파트', 해운중종점: '해운중학교종점-신마산교회', 해운중: '해운중학교종점-신마산교회', 가포고: '가포고등학교', 안계초: '안계초등학교', 양곡중: '양곡중학교', 호계중: '호계중학교', 창원터미널: '창원종합버스터미널', 경상대병원: '창원경상대병원종점(215)', '초소(내봉촌)': '내봉촌(음달마을)', 초소: '내봉촌(음달마을)', 가포LH: '가포LH1단지', '수정(토,휴일-마산로봇랜드)': '수정종점', 수정: '수정종점', 속천: '속천종점', 소계종점: '소계종점', 평성종점: '평성종점', 불모산동: '불모산종점', 덕동동: '덕동공영차고지', 대방동: '대방동종점', 인의동: '인의동터미널', 마산대: '마산대학교종점', 경남대: '경남대남부터미널종점-경남대방면', 신항: '신항서문입구', 진동: '진동', 무동: '무동센텀파라디아아파트', 중동유니시티: '유니시티1단지' };
const CIRCLE = { 220: ['창원중앙역', '창원시청', '창원종합버스터미널'], 221: ['창원중앙역', '창원종합버스터미널', '창원시청'], 224: ['창원종합버스터미널', '창원역'], 270: null };
// 창원과 마산 사이는 마창대교가 아니라 창원역이나 봉암로를 지난다. 그 사이의 큰 길목을 경유지로 넣는다
const BRT = ['창원시청', '창원종합버스터미널', '창원역', '육호광장', '어시장'], VIA = { 6000: ['성주사역', ...BRT.slice(1), '덕동공영차고지'], 5000: ['불모산종점', ...BRT.slice(1), '월영아파트'], 3004: ['진동', '어시장', '육호광장', '창원역', '창원중앙역'], 720: ['덕동공영차고지', '어시장', '육호광장', '창원역', '창원종합버스터미널', '대방동종점'], 730: ['덕동공영차고지', '어시장', '육호광장', '창원역', '청솔아파트종점'], 710: ['불모산종점', '창원종합버스터미널', '창원역', '마산대학교종점'] };
const routes = [], none = [], seen = new Map(), how = { 차례: 0, 길: 0 };
for (const r of readRaw('15152427')) {
  const raw = clean(r['노선번호']), no = /\((\d+)\)/.exec(raw)?.[1] || raw, n = Math.round(+/^[\d.]+/.exec(r['운행횟수'])?.[0] || 0), a = hhmm(clean(r['첫차출발'])), z = hhmm(clean(r['막차출발'])); if (!n || !a || !z) { none.push(no); continue; }
  const find = v => { const n = SAY[clean(v)] || clean(v); return cw.find(s => s.name === n) || resolve([n], cw)[0]; }, A = find(r['기점']), B = find(r['종점']), S = setOf(no); let L, turn, way = '차례';
  const fits = s => s && S.some(q => dist(q, s) < 900);
  if (S.length > 9 && (fits(A) || fits(B))) { const o = orderSet(core(S), fits(A) ? A : null, fits(B) && B !== A ? B : null); if (o) { L = trim(o.stops); turn = Math.max(0, L.indexOf(o.stops[o.turn])); } if (L && !fits(A)) console.log(no, '기점 다름', r['기점'], A?.name); }
  else { way = '길'; const v = CIRCLE[no] || VIA[no] || [], via = v.length ? resolve(v, cw) : [A, B].filter(Boolean), o = via.length > 1 && along(fill, graph, list, via); if (o) { L = o.stops; turn = o.turn; } }
  if (!L || L.length < 5) { none.push(`${no}(${r['기점']}-${r['종점']})`); continue; }
  how[way]++; const k = (seen.get(no) || 0) + 1; seen.set(no, k); const t = minutes(z) < 180 ? clock(minutes(z) + 1440) : z;
  const kind = /급행|좌석/.test(r['노선종류']) ? 'express' : /읍면/.test(r['노선종류']) ? 'rural' : /순환/.test(r['노선종류']) ? 'loop' : 'city', w = f => [a, t, Math.max(1, Math.round(n * f))];
  routes.push({ id: k > 1 ? no + '-' + k : no, no, kind, from: L[0].name, to: L[turn || L.length - 1].name, ...(turn > 0 && { turn }), stops: L, wd: [a, t, n], sat: w(.85), sun: w(.78), est: ['stops', 'runs'] });
}
writeCity('gyeongnam', 'changwon', { city: '경남 창원시', routes, sources: [source(15152427, '경상남도 창원시_시내버스 운행시간표', '2025-11-14', '번호, 기점, 종점, 첫차, 막차, 평일 횟수'), source(15063982, '경상남도 창원시_빅데이터_버스정보', '2018-01-01', '노선별로 서는 정류장(차례는 없어 추정)'), source(15067528, '국토교통부_전국 버스정류장 위치정보', '2026-11-09', '정류장 위치')] });
console.log(how, '넣지 않은 노선', none.join(', '));
