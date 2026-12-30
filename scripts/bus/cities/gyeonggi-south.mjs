#!/usr/bin/env node
// 경기 남부 21개 시군: 경기도 정류장 차례(gyeonggiRoutes)에 시군이 공개한 첫차, 막차, 배차간격을 붙인다. 방법은 data/bus/README.md
// 먼저: node scripts/bus/get.mjs 15040660 15138309 15041828 15052048 3035822 3079770 3045165 15175174 3074141 3066397 15118663 15129754
// 확인만: --report (붙지 않은 노선과 빠진 노선을 모두 보여 준다)
// Southern Gyeonggi: official stop order joined with each city's own first bus, last bus and interval. Everything else is marked as an estimate.
import { gyeonggiRoutes, hhmm, key, minutes, nationalStops, parseCsv, readRaw, writeCity, RAW } from '../lib.mjs';
import { confirmedTurn } from '../turn-calls.mjs';
import { fill, graphOf } from '../path.mjs';
import { siheungServices } from './siheung-service.mjs';
import fs from 'node:fs';
import path from 'node:path';

const REPORT = process.argv.includes('--report');
// 노선 번호 앞 세 자리는 면허를 준 시군이다. 서울이나 인천에서 떠나는 노선은 이것으로 시군을 정한다
const TOWN = { 200: '수원시', 204: '성남시', 208: '안양시', 210: '부천시', 213: '광명시', 214: '평택시', 216: '안산시', 220: '과천시', 223: '오산시', 224: '시흥시', 225: '군포시', 226: '의왕시', 227: '하남시', 228: '용인시', 230: '이천시', 231: '안성시', 232: '김포시', 233: '화성시', 234: '광주시', 237: '여주시', 240: '양평군' };
const SLUG = { 수원시: 'suwon', 성남시: 'seongnam', 안양시: 'anyang', 부천시: 'bucheon', 광명시: 'gwangmyeong', 평택시: 'pyeongtaek', 안산시: 'ansan', 과천시: 'gwacheon', 오산시: 'osan', 시흥시: 'siheung', 군포시: 'gunpo', 의왕시: 'uiwang', 하남시: 'hanam', 용인시: 'yongin', 이천시: 'icheon', 안성시: 'anseong', 김포시: 'gimpo', 화성시: 'hwaseong', 광주시: 'gwangju', 여주시: 'yeoju', 양평군: 'yangpyeong' };
const RURAL = ['양평군', '여주시', '이천시', '안성시'], NONE = ['06:00', '06:00', 0];

/** 엑셀이 날짜로 바꿔 버린 번호(11월 01일, Jan-52)까지 되돌린다 */
const num = v => { const s = String(v).replace(/^'|[[\]]|번$/g, '').replace(/\s/g, ''), d = /^(\d+)월(\d+)일$/.exec(s), e = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-(\d+)$/.exec(s); return d ? `${+d[1]}-${+d[2]}` : e ? `${'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(e[1]) / 3 + 1}-${+e[2]}` : s; };
const bare = v => key(String(v).replace(/^\(임시\)/, '').replace(/\(.*$/, ''));
/** 정류장 이름 맞추기: 온전히 같으면 2, 마침표로 나뉜 한 조각이 같으면 1 */
const alike = (a, b) => { if (bare(a) === bare(b)) return 2; const p = v => String(v).replace(/^\(임시\)|\(.*$/g, '').split(/[.,]/).map(key).filter(s => s.length > 1), B = p(b); return p(a).some(s => B.includes(s)) ? 1 : 0; };
const clock = v => hhmm(String(v ?? '').replace(/^'/, ''));
const text = t => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');

/** 첫차, 막차, 출퇴근 간격, 평소 간격 → [하루, 추정한 칸]. 출퇴근은 7~9시와 17~20시. 간격이 없으면 알려진 것은 첫차와 막차뿐이라 2회로 두고 추정 표시 */
function daily(first, last, peak, off, pm = false) {
  let a = clock(first), b = clock(last); if (!a) return null; b ||= a;
  let x = minutes(a), y = minutes(b);
  if (pm && y < 720) y += 720; // 안양 파일은 막차를 오후 12시간제로 적었다
  if (y < x) { if (y < 240 || x >= 1260 && y <= 420) y += 1440; /* 23:20 ~ 04:00은 밤새 다니는 심야버스다 */ else [x, y] = [y, x]; }
  if (y === x) return [[text(x), text(x), 1], []];
  peak = +peak || 0; off = +off || 0; if (!peak && !off) return [[text(x), text(y), 2], ['runs']];
  peak ||= off; off ||= peak;
  const rush = [[420, 540], [1020, 1200]].reduce((n, [s, e]) => n + Math.max(0, Math.min(y, e) - Math.max(x, s)), 0);
  return [[text(x), text(y), Math.max(2, Math.round(rush / peak + (y - x - rush) / off) + 1)], []];
}
/** 평일, 토, 일 셋을 노선 칸으로. 주말 시각이 비고 간격도 없으면 쉬는 날이다 */
function week(wd, sat, sun, known) {
  if (!wd) return null; const e = new Set(wd[1]);
  const day = d => { if (d) { d[1].forEach(k => e.add(k)); return d[0]; } return known ? NONE : undefined; };
  const o = { wd: wd[0], sat: day(sat), sun: day(sun) };
  for (const k of ['sat', 'sun']) if (!o[k] || JSON.stringify(o[k]) === JSON.stringify(o.wd)) delete o[k];
  if (o.sat && !o.sun) o.sun = o.wd; // 일요일이 비면 토요일 것을 쓰므로 적어 둔다
  return { ...o, est: [...e] };
}
const kindOf = (no, town, hint = '') => /공항/.test(hint) ? 'airport' : /마을/.test(hint) ? 'village' : /^반디|심야/.test(no) ? 'night' : /광역|직행|533|570|순환버스/.test(hint) || /^[MGP]\d/.test(no) || /^\d{4}(\D|$)/.test(no) && !/일반/.test(hint) ? 'metro' : /좌석|급행/.test(hint) ? 'express' : RURAL.includes(town) ? 'rural' : 'city';

// 시군이 공개한 노선 목록 -----------------------------------------------------------
const LIST = [], put = (town, src, no, from, to, w, more = {}) => LIST.push({ town, src, no: num(no), from, to, ...w, ...more });
for (const r of readRaw('15138309')) {
  const k = r['평일배차간격(분)'], p = r['출퇴근배차간격(분)'], h = r['주말배차간격(분)'], we = r['주말상행첫차시간'], off = !we || we === '00:00' && r['주말상행막차시간'] === '00:00';
  const w = off && !+h ? null : daily(off ? r['주중상행첫차시간'] : we, off ? r['주중상행막차시간'] : r['주말상행막차시간'], h, h);
  put('성남시', '15138309', r['노선명'], r['기점정류장명'], r['종점정류장명'], week(daily(r['주중상행첫차시간'], r['주중상행막차시간'], p, k), w, w, true), { hint: /^성남-/.test(r['운수회사명']) ? '마을' : '' });
}
for (const r of readRaw('15041828')) put('화성시', '15041828', r['노선번호'], r['기점'], r['종점'], week(...['평일', '토요일', '일요일'].map(d => daily(r[d + '상행첫차'], r[d + '상행막차'], r[d + '출퇴근배차'], r[d + '배차'])), true), { km: +r['인가거리'] });
for (const r of readRaw('15052048')) { const w = daily(r['주말상행첫차'], r['주말상행막차'], r['주말배차'], r['주말배차']); put('화성시', '15052048', r['노선번호'], r['기점'], r['종점'], week(daily(r['주중상행첫차'], r['주중상행막차'], r['출퇴근배차'], r['평일배차']), w, w, true), { km: +r['인가거리'], hint: '마을' }); }
for (const r of readRaw('3045165')) { const h = r['주말배차간격(일요일 기준)'], w = daily(r['주말상행첫차'], r['주말상행막차'], h, h, true); put('안양시', '3045165', r['노선번호'], r['기점'], r['종점'], week(daily(r['주중상행첫차'], r['주중상행막차'], r['출퇴근배차간격'], r['평일배차간격'], true), w, w, true), { km: +r['인가거리(왕복)'], hint: /만안|편안|학운|호계|평화/.test(r['운행업체']) ? '마을' : '' }); }
for (const r of readRaw('3074141')) {
  const w = daily(r['상행(공휴일 첫차)'], r['상행(공휴일 막차)'], r['배차간격(공휴일 첨두)'], r['배차간격(공휴일 비첨두)']);
  put('시흥시', '3074141', r['노선번호'], r['기점정류소'], r['종점정류소'], week(daily(r['상행(평일 첫차)'], r['상행(평일 막차)'], r['배차간격(평일 첨두)'], r['배차간격(평일 비첨도)']), w, w, true), { km: +r['총인가거리(킬로미터)'], via: r['경유지'], hint: r['업종'] + r['운행형태'] });
}
for (const r of readRaw('3035822')) { const [p, o = p] = r['배차간격'].split('~').map(v => parseInt(v, 10)); put('안산시', '3035822', r['노선번호'], r['기점'], r['종점'], week(daily(r['첫차시간'], r['막차시간'], p, o)), { via: r['정류소'] }); }
// 광주 파일은 칸 이름과 달리 '기점 첫차, 종점 첫차, 기점 막차, 종점 막차' 차례인 줄이 대부분이고 일부만 이름대로다. 가까운 둘이 짝이다. 00:00은 빈칸
for (const r of readRaw('3079770')) {
  const [a, b, c] = ['상행첫차', '상행막차', '하행첫차'].map(k => clock(r[k])).map(t => t === '00:00' ? null : t); if (!a) continue;
  const m = minutes, named = b && c && Math.abs(m(c) - m(a)) < Math.abs(m(b) - m(a)), last = named ? b : c || a;
  put('광주시', '3079770', r['노선번호'], r['기점'], r['종점'], week(daily(a, last, r['배차간격(첨두)'], r['배차간격(비첨두)'])));
}
// 양평은 출발 시각을 모두 적었다. 괄호 안 설명으로 쉬는 날을 가린다
for (const r of readRaw('3066397')) {
  const cell = r['기점 출발시간'].replace(/방학증회[^)]*/g, ''), T = { wd: [], sat: [] }, all = /\(토,일,공휴일만 운행\)/.test(cell), none = /토,일,공휴일,방학|평일만|주말미운행/.test(cell) || /\d\(토,일,공(휴일)? ?미운행\)\s*$/.test(cell) && !/^\d+$/.test(cell) && (cell.match(/미운행/g) || []).length === 1 && /^\[(33|40|31-)/.test(r['노선번호']);
  for (const m of cell.matchAll(/(\d{1,2}):(\d{2})\)?((?:\([^)]*\))?)/g)) { const t = hhmm(m[1] + ':' + m[2]), off = none || /미운행|공X/.test(m[3]) || /평일 \d+회/.test(cell) && cell[m.index - 1] === '('; // [평일 8회, 토,일,공 6회]: 괄호 친 시각은 평일만
    if (!all) T.wd.push(t); if (all || !off) T.sat.push(t); }
  const day = L => L.length ? L.sort() : NONE; if (!T.wd.length && !T.sat.length) continue;
  const w = { wd: day(T.wd), est: [] }; if (JSON.stringify(T.sat) !== JSON.stringify(T.wd)) w.sat = day(T.sat);
  put('양평군', '3066397', r['노선번호'], r['기점'], r['종점'], w, { via: r['경유지'], km: +r['거리(킬로미터)'], oneway: /편도/.test(r['종점 출발시간']) });
}
// 수원은 하루 인가횟수만 있다. 첫차와 막차는 아래에서 비슷한 노선으로 정한다
const SUWON = readRaw('15040660'); for (const r of SUWON) if (+r['인가횟수'] > 0) put('수원시', '15040660', r['노선명'], r['기점정류소'], r['종점정류소'], {}, { id: r['노선아이디'], runs: Math.round(+r['인가횟수']), km: +r['총인가거리(왕복)'], hint: r['업종'] + r['노선유형'] + r['운행형태'] });
// 여주 버스정보 DB(2023년): 여주, 이천, 양평 노선의 첫차와 막차. 번호가 같은 자료라 이름을 맞출 일이 없다. 간격은 없다
const YEOJU = new Map(); { const [h, ...R] = parseCsv(fs.readFileSync(path.join(RAW, '15118663.csv'))), c = n => h.indexOf(n); for (const r of R) if (r[0] === '노선운행정보테이블') { const d = daily(r[c('노선운행_상행첫차출발시각')], r[c('노선운행_상행막차출발시각')]); if (d && !YEOJU.has(r[c('노선운행_관리번호')])) YEOJU.set(r[c('노선운행_관리번호')], d); } }
// 전국 노선 현황(2026-07): 지금 다니는 번호와 양 끝 정류장, 종류
const NOW = readRaw('15129754').filter(r => r['정산사업자'] === '티머니' && /경기|경기광역/.test(r['교통수단 상세구분명'])).map(r => ({ no: num(r['노선번호']), from: r['기점 정류장 명'], to: r['종점 정류장 명'], n: +r['경유정류장수'], km: +r['노선길이'] / 1000 || 0, hint: r['교통수단 상세구분명'] }));

// 정류장 차례 -----------------------------------------------------------------------
const north = /고양|남양주|파주|의정부|양주|구리|포천|동두천|가평|연천/, G = [];
const provincial = new Map();
for (const r of gyeonggiRoutes()) {
  provincial.set(r.id, r);
  const S = r.stops.filter((s, i, a) => s && s !== a[i - 1]); if (S.length < 2 || r.id.startsWith('241')) continue; // 241은 시외버스
  const c = S[0].city, own = /^경기/.test(c) ? !north.test(c) && c.slice(4) : /^(서울|인천)/.test(c) && !/의정부/.test(S.at(-1).city + (r.stops[r.turn - 1]?.city || '')) && TOWN[r.id.slice(0, 3)];
  if (own) G.push({ id: r.id, no: num(r.no), town: own, S, turn: S.indexOf(r.stops[r.turn - 1]), missing: r.missing });
}
/** 목록의 한 줄과 노선이 같은 노선인지: 기점은 앞쪽이나 끝, 종점은 어디든 */
const fit = (g, q) => { let a = 0, b = 0; for (const s of g.S) { a = Math.max(a, alike(q.from, s.name)); b = Math.max(b, alike(q.to, s.name)); if (a + b === 4) break; } const c = Math.max(alike(q.from, g.S[0].name), alike(q.from, g.S.at(-1).name)); return a + b ? a + b + c * .5 + (q.town === g.town ? .5 : 0) + (q.n ? 1 - Math.min(1, Math.abs(q.n - g.S.length - g.missing) / g.S.length) : 0) : 0; };
/** 번호가 같은 것끼리 점수가 높은 짝부터 하나씩 */
function pair(L, R, least) {
  const by = Map.groupBy(R, g => g.no), P = [];
  for (const q of L) for (const g of by.get(q.no) || []) { const v = fit(g, q); if (v >= least) P.push([v, q, g]); }
  const A = new Map(), B = new Map(); for (const [, q, g] of P.sort((x, y) => y[0] - x[0])) if (!A.has(q) && !B.has(g)) { A.set(q, g); B.set(g, q); }
  return B;
}
const ID = new Map(G.map(g => [g.id, g])), got = new Map();
for (const q of LIST) if (q.id && ID.has(q.id)) got.set(ID.get(q.id), q);
for (const [g, q] of pair(LIST.filter(q => ![...got.values()].includes(q)), G.filter(g => !got.has(g)), 2)) got.set(g, q);
const now = pair(NOW, G, 2.5);

const R = [], out = { old: [], drt: [], gap: [], lost: [] };
const len = S => S.reduce((d, s, i) => i ? d + Math.hypot((s.lat - S[i - 1].lat) * 111, (s.lon - S[i - 1].lon) * 88) : 0, 0) * 1.25;
/** 종점 이름: 목록에 적힌 종점이 돌아서는 자리 가까이(다섯 정류장 안) 있으면 그 이름 */
const end = (g, to) => { const t = g.turn > 0 ? g.turn : g.S.length - 1, L = to ? g.S.map((s, i) => [Math.abs(i - t), s, alike(to, s.name)]).filter(v => v[2] && v[0] <= 5).sort((a, b) => b[2] - a[2] || a[0] - b[0]) : []; return (L[0]?.[1] || g.S[t]).name; };
const base = (g, hint, to) => ({ id: g.id, no: g.no, kind: kindOf(g.no, g.town, hint), from: g.S[0].name, to: end(g, to), ...(g.turn > 0 && g.turn < g.S.length && { turn: g.turn }), stops: g.S, town: g.town, est: new Set() });
for (const g of G) {
  const q = got.get(g), n = now.get(g), r = base(g, (q?.hint || '') + (n?.hint || ''), q?.to);
  if (/똑버스|DRT/.test(g.no)) { out.drt.push(g); continue; } // 부르면 오는 버스라 정해진 노선이 없다
  if (!q && !n) { out.old.push(g); continue; }
  if (/전세/.test(g.no)) { out.old.push(g); continue; }
  if (q?.wd) Object.assign(r, { wd: q.wd, sat: q.sat, sun: q.sun, est: new Set(q.est) });
  else if (q?.runs) r.runs = q.runs;
  if (!r.wd && YEOJU.has(g.id)) { const [d, e] = YEOJU.get(g.id); r.wd = d; r.est = new Set(e); }
  if (g.missing > g.S.length * .25) r.est.add('stops');
  r.src = q?.src; R.push(r);
}
// 정류장 차례가 빠진 노선: 안양은 시가 공개한 차례로, 나머지는 경유지로 채우고 인가거리와 맞는 것만 쓴다
const NEAR = nationalStops().filter(s => /^(경기|서울|인천)/.test(s.city)).map(s => ({ s, k: key(s.name) })), PLAIN = NEAR.map(o => o.s);
/** 경유지 이름 → 정류장. 같은 이름이 여럿이면 바로 앞 경유지에서 가까운 것 */
function viaStops(names, town) {
  const stops = [], miss = [], T = NEAR.filter(o => o.s.city.includes(town));
  for (const n of names) {
    const k = key(n), p = stops.at(-1), d = o => p ? Math.hypot(o.s.lat - p.lat, (o.s.lon - p.lon) * .8) : 0;
    const L = [T.filter(o => o.k === k), T.filter(o => o.k.includes(k)), NEAR.filter(o => o.k === k)].find(L => L.length);
    if (L) stops.push(L.reduce((a, b) => d(b) < d(a) ? b : a).s); else miss.push(n);
  }
  return { stops, miss };
}
const at = new Map(nationalStops().map(s => [s.id, s])), used = new Set(got.values()), ANYANG = Map.groupBy(readRaw('15175174'), r => num(r['노선명']));
for (const q of LIST) {
  if (used.has(q) || !q.wd && !q.runs) continue; if (/똑버스|DRT/.test(q.no)) { out.drt.push(q); continue; }
  let S = null, est = new Set(q.est), turn = 0;
  if (q.town === '안양시' && ANYANG.has(q.no)) S = ANYANG.get(q.no).map(r => at.get('GGB' + r['경유정류소아이디'])).filter((s, i, a) => s && s !== a[i - 1]);
  if (S) { const n = [q.from, q.to].filter(v => S.some(s => alike(v, s.name))).length; if (n < (q.hint === '마을' ? 2 : 1)) S = null; } // 번호가 같은 다른 노선(시내 1번과 마을 1번). 시내버스 차고지는 정류장 목록에 없기도 하다
  if (!S && /\(예약\)|예약\)/.test(q.no)) { const m = R.find(r => r.no === q.no.replace(/\((출근|퇴근)?예약\)/, '') && r.town === q.town); if (m) { S = m.stops; turn = m.turn || 0; est.add('stops'); } }
  q.km ||= NOW.find(n => n.no === q.no && alike(n.from, q.from) && alike(n.to, q.to))?.km;
  if (!S && q.km) {
    const names = [q.from, ...(q.via || '').split(/[,\-]/), q.to].map(s => s.replace(/\(.*$/, '').trim()).filter(Boolean), v = viaStops(names, q.town);
    if (v.stops.length >= 2 && v.miss.length <= names.length / 3) {
      const V = v.stops.filter((s, i, a) => s !== a[i - 1]), box = [Math.max(...V.map(s => s.lat)) - Math.min(...V.map(s => s.lat)), Math.max(...V.map(s => s.lon)) - Math.min(...V.map(s => s.lon))];
      if (V.length >= 2 && box[0] < .5 && box[1] < .6 && len(V) / 1.25 * (q.oneway ? 1 : 2) < q.km * 1.2) {
        const la = V.map(s => s.lat), lo = V.map(s => s.lon), P = PLAIN.filter(s => s.lat > Math.min(...la) - .05 && s.lat < Math.max(...la) + .05 && s.lon > Math.min(...lo) - .06 && s.lon < Math.max(...lo) + .06);
        const g = graphOf(V), go = fill(g, V, P), back = q.oneway ? null : fill(g, [...V].reverse(), P), km = go.km + (back?.km || 0);
        if (!go.miss.length && !back?.miss.length && Math.abs(km / q.km - 1) < .2) { S = [...go.stops, ...(back?.stops || [])].filter((s, i, a) => s !== a[i - 1]); turn = back ? go.stops.length - 1 : 0; est.add('stops'); }
      }
    }
  }
  if (!S || S.length < 2) { out.lost.push(q); continue; }
  const id = `${SLUG[q.town]}-${q.src}-${q.no}`; let k = id, i = 2; while (R.some(r => r.id === k)) k = id + '~' + i++;
  R.push({ id: k, no: q.no, kind: kindOf(q.no, q.town, q.hint), from: q.from, to: q.to, ...(turn && { turn }), stops: S, town: q.town, wd: q.wd, sat: q.sat, sun: q.sun, runs: q.runs, est, src: q.src });
}
// 이웃한 두 정류장이 멀면 종류를 한 단계 올린다. 고속도로를 타는 시내버스가 있다
const GAP = [['village', 6], ['city', 12], ['rural', 20], ['express', 45], ['metro', 60]];
for (const r of [...R]) {
  const far = Math.max(...r.stops.slice(1).map((s, i) => len([r.stops[i], s]) / 1.25)) * 1.01; if (r.kind === 'airport') continue;
  const lim = Object.fromEntries(GAP); lim.night = 12;
  if (far > lim[r.kind]) { const k = GAP.find(([n, l]) => l >= far && l > lim[r.kind])?.[0]; if (k) r.kind = k; else { out.gap.push(r); R.splice(R.indexOf(r), 1); } }
}
// 시간을 모르는 노선: 종류와 길이가 비슷한 노선 아홉의 가운데 값. 도시와 농촌은 나눈다 -----------------
const mid = a => a.sort((x, y) => x - y)[a.length >> 1], plain = d => typeof d[2] === 'number' ? d : [d[0], d.at(-1), d.length];
const known = R.filter(r => r.wd && !r.est.has('runs') && !/출근|퇴근|예약|학생/.test(r.no) && plain(r.wd)[2] > 0).map(r => ({ r: { kind: r.kind, town: r.town, wd: plain(r.wd), sat: r.sat && plain(r.sat) }, km: len(r.stops) }));
const tally = {}; for (const r of R) {
  const c = tally[r.town] ||= { all: 0, runs: 0, hours: 0, stops: 0 }; c.all++;
  if (!r.wd || r.est.has('runs') && r.wd[2] === 2 && r.wd[0] !== r.wd[1]) {
    const L = len(r.stops), away = o => Math.abs(Math.log(o.km / L)) + (o.r.kind === r.kind ? 0 : 2) + (RURAL.includes(o.r.town) === RURAL.includes(r.town) ? 0 : .7) + (o.r.town === r.town ? 0 : .15), N = [...known].sort((a, b) => away(a) - away(b)).slice(0, 9).map(o => o.r);
    const ride = mid(N.map(o => o.wd[2] > 1 ? (minutes(o.wd[1]) - minutes(o.wd[0])) / (o.wd[2] - 1) : 600));
    const e = r.wd ? null : /출근/.test(r.no) ? ['07:00', '07:30', 2] : /퇴근/.test(r.no) ? ['18:00', '18:30', 2] : null;
    if (r.wd) { if (!r.src || r.src === '15118663') r.wd = [r.wd[0], r.wd[1], Math.max(2, Math.round((minutes(r.wd[1]) - minutes(r.wd[0])) / ride) + 1)]; }
    else if (e) { r.wd = r.runs ? [e[0], e[1], r.runs] : e; r.sat = r.sun = NONE; r.est.add('hours'); if (!r.runs) r.est.add('runs'); }
    else {
      const a = text(Math.round(mid(N.map(o => minutes(o.wd[0]))) / 5) * 5), b = text(Math.round(mid(N.map(o => minutes(o.wd[1]))) / 5) * 5), n = r.runs || mid(N.map(o => o.wd[2])), rest = mid(N.map(o => (o.sat || o.wd)[2] / o.wd[2]));
      r.wd = n > 1 ? [a, b, n] : [a, a, 1]; const w = Math.round(n * rest); if (w < n && w) r.sat = r.sun = [a, b, w]; r.est.add('hours'); if (!r.runs || r.sat) r.est.add('runs');
    }
  }
  for (const k of ['runs', 'hours', 'stops']) if (r.est.has(k)) c[k]++;
}
// 안산 N60, N70, N80(심야 부엉이버스): 공식 파일에 시간이 없어 낮 노선의 시간이 붙었다. 시가 2022-10-21에 연 대로 금, 토요일 23시 ~ 2시, 50 ~ 60분 간격으로 둔다
// (https://www.ajunews.com/view/20220926101520277, 지금도 같은지는 몰라 추정). 형식에 금요일이 따로 없어 토요일만 적는다(단순화)
for (const r of R) if (r.town === '안산시' && /^N\d/.test(r.no)) { Object.assign(r, { kind: 'night', wd: NONE, sat: ['23:00', '26:00', 4], sun: NONE }); r.est.add('hours').add('runs'); }
const F = (n, name, use, date, s = 'https://www.data.go.kr/data/' + n + '/fileData.do') => ({ n: String(n), name, license: '이용허락범위 제한 없음', url: s, date, for: use });
const SRC = [F(15138309, '경기도 성남시_버스노선_현황', '첫차, 막차, 배차간격', '2026-11-12'), F(15041828, '경기도 화성시_시내버스노선현황', '첫차, 막차, 배차간격', '2026-02-01'), F(15052048, '경기도 화성시_마을버스노선현황', '첫차, 막차, 배차간격', '2026-02-01'), F(3045165, '경기도 안양시_버스노선 정보', '첫차, 막차, 배차간격', '2026-06-30'), F(3074141, '경기도 시흥시_버스현황', '첫차, 막차, 배차간격', '2026-08-19'), F(3035822, '경기도 안산시_시내버스노선 정보', '첫차, 막차, 배차간격', '2026-02-05'), F(3079770, '경기도 광주시_버스노선정보', '첫차, 막차, 배차간격', '2026-08-07'), F(3066397, '경기도 양평군_버스정보', '출발 시각', '2026-10-29'), F(15040660, '경기도 수원시_시내버스노선현황', '하루 횟수', '2026-09-15')];
for (const [town, slug] of Object.entries(SLUG)) {
  const L = R.filter(r => r.town === town).sort((a, b) => a.no.localeCompare(b.no, 'ko', { numeric: true }) || (a.id < b.id ? -1 : 1)); if (!L.length) continue;
  for (const r of L) {
    if (!r.est.has('stops') && r.turn) r.turn = confirmedTurn(r, r.stops, provincial.get(r.id));
  }
  const sources = [{ name: "경기데이터드림 '버스노선 경유정류소 정보'", license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15124068/fileData.do', date: '2026-12-24', for: '정류장 순서' }, F(15129754, '국토교통부_대중교통 노선현황', '지금 다니는 노선인지 확인, 종류', '2026-07-03')];
  for (const s of SRC) if (L.some(r => r.src === s.n)) sources.push(s);
  if (L.some(r => !r.src && YEOJU.has(r.id))) sources.push(F(15118663, '경기도 여주시_버스정보DB', '첫차, 막차', '2023-08-17'));
  if (town === '안양시') sources.push(F(15175174, '경기도 안양시_대중교통 노선별 정류소 현황', '경기도 자료에 없는 노선의 정류장 순서', '2026-08-31'));
  if (slug === 'siheung') siheungServices(L, readRaw('3074141'), daily, NONE);
  writeCity('gyeonggi-south', slug, { city: '경기 ' + town, sources: sources.map(({ n, ...s }) => s), routes: L.map(({ town: _, runs, src, est, sat, sun, ...r }) => ({ ...r, ...(sat && { sat }), ...(sun && { sun }), ...(est.size && { est: [...est] }) })) });
}
console.table(tally);
console.log('시 목록에도 전국 현황에도 없어 뺀 노선', out.old.length, '| 부르면 오는 버스', out.drt.length, '| 정류장 사이가 너무 먼 노선', out.gap.length, '| 정류장 차례를 몰라 못 넣은 노선', out.lost.length);
if (REPORT) for (const [k, L] of Object.entries(out)) for (const [t, M] of Map.groupBy(L, r => r.town)) console.log(k, t, M.length, M.map(r => r.no).join(' '));
