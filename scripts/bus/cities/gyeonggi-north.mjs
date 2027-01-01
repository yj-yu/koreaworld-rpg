#!/usr/bin/env node
// 경기 북부 열 개 시군: 정류장 차례는 경기도 파일(gyeonggiRoutes), 시간은 시군이 공개한 표. 표가 없는 곳은 추정으로 표시
// 먼저: node scripts/bus/get.mjs 3033930 3033941 15162272 3079226 15083827 15138185 15150947 3072960 15129754
import { clean, gyeonggiRoutes, hhmm, key, minutes, nationalStops, readRaw, writeCity } from '../lib.mjs';
import { fill, findStops, graphOf } from '../path.mjs';

const CITY = { goyang: '고양시', namyangju: '남양주시', paju: '파주시', uijeongbu: '의정부시', yangju: '양주시', guri: '구리시', pocheon: '포천시', dongducheon: '동두천시', gapyeong: '가평군', yeoncheon: '연천군' };
// 노선 번호 앞 세 자리는 면허를 준 시군. 서울이나 인천에서 떠나는 노선은 이것으로 나눈다(경기 남부 스레드와 나눈 몫)
const LICENCE = { 207: '의정부시', 215: '동두천시', 218: '고양시', 219: '고양시', 221: '구리시', 222: '남양주시', 229: '파주시', 235: '양주시', 236: '포천시', 238: '연천군', 239: '가평군' };
const far = (a, b) => Math.hypot(a.lat - b.lat, (a.lon - b.lon) * .79) * 111e3;
const kmOf = L => L.reduce((n, s, i) => n + (i ? far(s, L[i - 1]) * 1.25 : 0), 0) / 1000;
const no0 = v => clean(v).replace(/번$/, '');

/* 1. 경기도 파일에서 이 지역 몫 고르기. 241은 시외버스, 똑버스는 부르면 오는 버스라 뺀다 */
const pool = [];
for (const r of gyeonggiRoutes()) {
  const [sido, town] = r.stops[0].city.split(' '), out = /^(서울|인천)/.test(sido);
  const home = Object.values(CITY).includes(town) ? town : /^P940\d\(퇴근\)/.test(r.no) ? '의정부시' : out ? LICENCE[r.id.slice(0, 3)] : null;
  if (!home || /^2[49][019]/.test(r.id) || /똑버스|전세|개성|DRT/.test(r.no) || r.id === '207000012') continue; // 111번은 서울 면허라 서울 파일에 있다
  pool.push({ ...r, no: no0(r.no), home });
}

/* 2. 시군이 공개한 시간표를 { no, from, to, wd, sat, sun, est, by } 로 */
const span = (a, b) => { const t = hhmm(a); let u = hhmm(b); if (!t || !u) return null; if (minutes(u) < minutes(t)) u = String(+u.slice(0, 2) + 24).padStart(2, '0') + u.slice(2); return [t, u]; };
/** 첫차, 막차, 출퇴근 배차(아침저녁 다섯 시간), 나머지 배차(분) → [첫차, 막차, 횟수] */
function runs(a, b, rush, gap) {
  const s = span(a, b); if (!s) return null;
  const dur = minutes(s[1]) - minutes(s[0]); if (dur <= 0) return [s[0], s[0], 1];
  if (!rush && !gap) return null;
  const peak = rush && gap ? Math.min(dur, 300) : rush ? dur : 0;
  return [...s, Math.max(1, Math.round((rush ? peak / rush : 0) + (gap ? (dur - peak) / gap : 0)) + 1)];
}
const NONE = ['06:00', '06:00', 0], mid = v => { const n = String(v).match(/\d+/g)?.map(Number); return n ? (n[0] + (n[1] ?? n[0])) / 2 : 0; };
const list = [];
for (const pk of ['3033930', '3033941']) for (const r of readRaw(pk)) {
  if (!r['노선번호']) continue;
  const up = r['주중상행첫차'] ? '상행' : '하행', q = +r['출퇴근배차'], g = +r['평일배차'], w = +r['주말배차'];
  const wd = runs(r[`주중${up}첫차`], r[`주중${up}막차`], q, g), we = w ? runs(r[`주말${up}첫차`], r[`주말${up}막차`], 0, w) : NONE;
  list.push({ no: no0(r['노선번호']), from: r['기점'], to: r['종점'], wd: wd || (q || g ? null : NONE), sat: we, sun: we, by: '남양주시', village: pk === '3033941' });
}
for (const r of readRaw('15162272')) {
  const d = k => runs(r[k + '상행첫차'], r[k + '상행막차'], +r[k + '출퇴근배차'], +r[k + '배차']);
  if (r['노선번호']) list.push({ no: no0(r['노선번호']), from: r['기점'], to: r['종점'], wd: d('평일'), sat: d('토요일'), sun: d('일요일'), by: r['관할관청'] });
}
for (const r of readRaw('3079226')) {
  if (!r['노선번호']) continue;
  const a = ['05:00', '23:00'], w = mid(r['주말배차간격']), d = mid(r['주중배차간격']);
  const we = w ? runs(...a, 0, w) : NONE; list.push({ no: no0(r['노선번호']), from: r['기점'], to: r['종점'], wd: runs(...a, 0, d || w), sat: we, sun: we, est: ['hours'], by: '고양시', village: /^0/.test(r['노선번호']) });
}
for (const r of readRaw('15083827')) if (r['기점첫차시간'] && r['배차간격']) {
  list.push({ no: no0(r['노선번호']), from: r['기점정류소명'], to: r['종점정류소명'], wd: runs(r['기점첫차시간'], r['기점막차시간'], 0, mid(r['배차간격'])), by: '파주시', village: true });
}
const byId = new Map(); // 양주시 배차 현황은 노선 식별자로 적혀 있고 하루 횟수가 있다. 요일 유형 1 평일, 2 토, 3 일, 4 공휴일
for (const r of readRaw('15150947')) {
  const s = span(r['상행시작시간'], r['상행종료시간']), n = +r['버스운행회수'], k = { 1: 'wd', 2: 'sat', 3: 'sun' }[r['요일유형']]; if (!s || !k) continue;
  const v = n ? [...s, n] : runs(...s, +r['혼잡배차간격'], +r['비혼잡배차간격']); if (v) byId.set(r['노선식별자'], { ...byId.get(r['노선식별자']), [k]: v });
}

/* 3. 시간표와 정류장 차례 맞추기: 번호가 같고 기점이나 종점 이름이 맞는 것 */
const like = (a, b) => { const x = key(a), parts = clean(b).split(/[.,]/).map(key).concat(key(b)); return x.length > 1 && parts.some(y => y.length > 1 && (x.includes(y) || y.includes(x))); };
const got = new Map(), lone = [];
for (const e of list) {
  const C = pool.filter(r => r.no === e.no).map(r => {
    const own = LICENCE[r.id.slice(0, 3)] === e.by || r.home === e.by || (e.by === '남양주시' && /^2(21|34)/.test(r.id)) || (e.by === '고양시' && /^232/.test(r.id));
    const a = r.stops.slice(0, 4).some(s => like(s.name, e.from)), b = r.stops.some(s => like(s.name, e.to));
    return [(own ? 2 : 0) + (a ? 2 : 0) + (b ? 1 : 0), r];
  }).filter(q => q[0] >= 3 && !got.has(q[1].id)).sort((a, b) => b[0] - a[0]);
  if (!C.length) { // 이름은 달라도 그 시군 면허에 같은 번호가 하나뿐이면 그 노선이다
    const own = pool.filter(r => r.no === e.no && !got.has(r.id) && (LICENCE[r.id.slice(0, 3)] === e.by || r.home === e.by)); if (own.length === 1) C.push([2, own[0]]);
  }
  if (C.length) got.set(C[0][1].id, e); else lone.push(e);
}

/* 4. 시간표가 없는 노선 */
const pajuNow = new Map(readRaw('15138185').map(r => [r['노선식별자'], +r['인가대수']])); // 파주시에 지금 다니는 노선과 차량 수
const LISTED = new Set(['고양시', '남양주시', '동두천시', '연천군']); // 노선표가 있는 시군: 표에 없는 번호는 이제 다니지 않는 노선으로 본다
const kindOf = (r, e) => /^N|N$/.test(r.no) ? 'night' : /^(M|G|P)?\d{4}|^[MGP]/.test(r.no) ? 'metro' : e?.village || /^땡큐|^0/.test(r.no) ? 'village' : /가평|연천/.test(r.home) || /포천|동두천/.test(r.home) && /-/.test(r.no) ? 'rural' : 'city';
// 나들목과 영업소는 지나가는 자리라 빼고, 돌아서는 곳도 아닌데 12 km 넘게 튀었다 돌아오는 정류장은 자리가 틀린 것으로 보고 뺀다
const PASS = /(IC|JC|TG)\d*$|(구리|시흥)영업소|미정차|미경유|\(경유\)/, odd = new Set();
function tidyUp(r) {
  const L = r.stops.map((s, i) => ({ s, turn: i === r.turn && i > 0 })).filter(q => !PASS.test(q.s.name) || q.turn), ti = L.findIndex(q => q.turn);
  const K = L.filter((q, i) => {
    const a = L[i - 1]?.s, b = L[i + 1]?.s; if (!a || !b || Math.abs(i - ti) <= 1 && ti > 0 || far(a, q.s) + far(q.s, b) - far(a, b) < 12e3 || far(a, b) > 6e3) return true;
    odd.add(`${r.no} ${q.s.name}`); return false;
  });
  const O = K.filter((q, i) => !i || q.s !== K[i - 1].s); let turn = O.findIndex(q => q.turn);
  if (turn < 0 && r.turn > 0) turn = Math.min(O.length - 1, r.turn);
  return { stops: O.map(q => q.s), turn: Math.max(0, turn) };
}
const LIMIT = { village: 5.5e3, city: 11.5e3, rural: 19e3, night: 11.5e3 };
// 노선표가 없는 시군은 교통카드 정산 노선(2026년 7월)에 같은 번호와 같은 기점이나 종점이 있는지 본다. 노선표가 있는 동두천에서 재면 21개 중 19개가 여기 있다
const card = new Map();
for (const t of readRaw('15129754')) { const k = t['노선번호'].replace(/[(번].*/, '').trim(); if (!card.has(k)) card.set(k, []); card.get(k).push([key(t['기점 정류장 명']), key(t['종점 정류장 명'])]); }
const running = r => { const K = [...new Set(r.stops.map(s => key(s.name).slice(0, 4)))].filter(k => k.length > 1); return (card.get(r.no.replace(/\(.*/, '')) || []).some(([a, b]) => K.some(k => a.startsWith(k) || b.startsWith(k))); };
const sure = r => got.has(r.id) || byId.has(r.id) || LISTED.has(r.home) || r.home === '파주시' || /^[MGP]|^\d{4}/.test(r.no) || running(r), served = new Set(pool.filter(r => sure(r)).flatMap(r => r.stops.map(s => key(s.name)))), idle = new Set();
// 확인되지 않는 노선은 빼되, 빼면 버스가 끊기는 정류장이 여섯 곳 넘는 노선은 남긴다
for (const r of pool.filter(r => !sure(r)).sort((a, b) => b.stops.length - a.stops.length)) { const K = new Set(r.stops.map(s => key(s.name)).filter(k => !served.has(k))); if (K.size > 6) K.forEach(k => served.add(k)); else idle.add(r.id); }
const out = Object.fromEntries(Object.values(CITY).map(c => [c, []])), gone = [];
for (const r of pool) {
  const e = got.get(r.id), y = byId.get(r.id), est = new Set(e?.est || []); let t = e?.wd ? e : y?.wd ? y : null;
  if (!e && !y && (r.home === '파주시' ? !pajuNow.has(r.id) : LISTED.has(r.home) || idle.has(r.id))) { gone.push(r.home + ' ' + r.no); continue; }
  const { stops, turn } = tidyUp(r), leg = Math.max(0, ...stops.map((s, i) => i ? far(s, stops[i - 1]) : 0)); if (stops.length < 2 || leg > 58e3) { gone.push(r.home + ' ' + r.no + '(차례)'); continue; }
  let kind = kindOf(r, e); if (leg > (LIMIT[kind] ?? 1e9)) kind = kind === 'village' && leg < 11.5e3 ? 'city' : leg < 44e3 ? 'express' : 'metro';
  if (!t) {
    const km = kmOf(stops), lap = km / (kind === 'metro' ? 28 : 19) * 60 + 15, n = pajuNow.get(r.id), work = /출근|퇴근/.exec(r.no)?.[0];
    if (work) t = { wd: work === '출근' ? ['06:20', '08:00', 5] : ['17:50', '19:30', 5], sat: NONE, sun: NONE };
    else if (kind === 'night') t = { wd: ['23:40', '26:30', 4] };
    else {
      // 차량 수를 알면 한 바퀴 시간으로, 모르면 같은 지역의 시간표에 나온 비슷한 노선의 가운데 값으로
      const guess = n ? n * 1020 / lap : { city: /의정부|구리/.test(r.home) ? 60 : 16, village: 30, rural: 4, metro: 40, express: 24 }[kind];
      t = { wd: kind === 'rural' ? ['07:00', '19:30', Math.round(guess)] : ['05:20', '22:40', Math.max(2, Math.round(guess))] };
    }
    est.add('hours').add('runs');
  }
  if (r.missing > stops.length * .3) est.add('stops'); // 자리를 모르는 정류장이 많아 군데군데 빈 노선
  out[r.home].push({ id: r.id, no: r.no.replace(/\((출근|퇴근)\)/, ''), kind, from: stops[0].name, to: (turn ? stops[turn] : stops.at(-1)).name, ...(turn && { turn }), stops, wd: t.wd, ...(t.sat && { sat: t.sat }), ...(t.sun && { sun: t.sun }), ...(est.size && { est: [...est] }) });
}

/* 5. 시간표만 있고 정류장 차례가 없는 노선(대부분 마을버스): 기점과 종점을 길로 잇고 길가 정류장을 채운다 */
const miss = [];
for (const town of new Set(lone.map(e => e.by))) {
  const L = [], near = nationalStops().filter(s => s.city.includes(town));
  for (const e of lone.filter(e => e.by === town && e.wd)) {
    const at = (n, p) => { for (const q of [n, ...clean(n).replace(/\([^)]*\)/g, '').split(/[.,_]/)]) { const S = key(q).length > 1 ? findStops(q, { list: near, near: p }) : []; if (S[0]) return S[0]; } return null; };
    const b0 = at(e.to), a = at(e.from, b0 && [b0.lat, b0.lon]), b = a && at(e.to, [a.lat, a.lon]);
    if (!a || !b || far(a, b) < 500) miss.push(`${town} ${e.no}(${e.from}~${e.to})`); else L.push([e, a, b]);
  }
  if (!L.length) continue;
  const G = graphOf(L.flatMap(q => [q[1], q[2]]));
  for (const [e, a, b] of L) {
    const go = fill(G, [a, b], near), back = fill(G, [b, a], near); if (go.miss.length || back.miss.length) { miss.push(`${town} ${e.no}(${e.from}~${e.to})`); continue; }
    const stops = [...go.stops, ...back.stops.slice(1, -1)].filter((s, i, x) => !i || s !== x[i - 1]);
    out[town].push({ id: 'est-' + key(e.no) + '-' + out[town].length, no: e.no, kind: e.village ? 'village' : 'city', from: a.name, to: b.name, turn: go.stops.length - 1, stops, wd: e.wd, ...(e.sat && { sat: e.sat }), ...(e.sun && { sun: e.sun }), est: [...new Set(['stops', ...(e.est || [])])] });
  }
}

/* 의정부시 마을버스: 경유 정류장 이름이 차례대로 적혀 있다. 돌아오는 길은 길 건너 같은 이름의 정류장으로 되짚는다 */
{
  const near = nationalStops().filter(s => /의정부시|양주시|서울/.test(s.city) && s.lat > 37.66 && s.lat < 37.83 && s.lon > 126.98 && s.lon < 127.2), names = new Map(); let hit = 0, all = 0;
  for (const s of near) { const k = key(s.name); if (!names.has(k)) names.set(k, []); names.get(k).push(s); }
  const find = n => names.get(key(n)) || [];
  for (const r of readRaw('3072960')) {
    const raw = [r['기점'], ...r['경유지'].split('-'), r['종점']].flatMap(n => find(n).length || !/[,.]/.test(n) ? [n] : [n.split(/[,.]/).find(p => find(p).length) || n]).filter(n => key(n)); all += raw.length;
    const ok = raw.filter(n => find(n).length); hit += ok.length; if (ok.length < 4) { miss.push('의정부시 ' + r['노선번호']); continue; }
    // 이름마다 자리가 여럿이면 앞뒤가 가장 짧게 이어지는 자리를 고른다
    const walk = (L, avoid) => {
      let W = L[0].map(s => [avoid.has(s) ? 150 : 0, [s]]);
      for (const O of L.slice(1)) W = O.map(s => { const b = W.map(([d, p]) => [d + far(p.at(-1), s) + (avoid.has(s) ? 150 : 0), p]).sort((a, c) => a[0] - c[0])[0]; return [b[0], [...b[1], s]]; });
      return W.sort((a, c) => a[0] - c[0])[0][1];
    };
    const L = ok.map(find), go = walk(L, new Set()), back = walk([[go.at(-1)], ...L.slice(0, -1).reverse()], new Set(go));
    const tidy = P => P.filter((s, i) => !i || s !== P[i - 1] && far(s, P[i - 1]) < 5e3), up = tidy(go), stops = tidy([...up, ...back.slice(1)]);
    if (stops.at(-1) === stops[0]) stops.pop();
    const [t, u] = span(r['기점첫차출발시간'], r['기점막차출발시간']);
    out['의정부시'].push({ id: 'v' + clean(r['노선번호']).replace(/[()]/g, ''), no: clean(r['노선번호']), kind: 'village', from: up[0].name, to: up.at(-1).name, turn: up.length - 1, stops, wd: [t, u, +r['운행횟수']], est: ['stops'] });
  }
  console.log(`의정부 마을버스 정류장 이름 ${hit}/${all}개를 찾음`);
}

/* 6. 쓰기 */
const FREE = '이용허락범위 제한 없음', src = (n, name, date, what) => ({ name, license: FREE, url: `https://www.data.go.kr/data/${n}/fileData.do`, date, for: what });
const S = {
  남양주시: [src(3033930, '경기도 남양주시_버스노선(시내버스) 정보', '2026-02-13', '첫차, 막차, 배차간격'), src(3033941, '경기도 남양주시_버스노선(마을버스) 정보', '2026-02-13', '첫차, 막차, 배차간격')],
  동두천시: [src(15162272, '경기도 동두천시_버스노선 정보', '2026-08-27', '첫차, 막차, 배차간격')],
  고양시: [src(3079226, '경기도 고양시_버스노선별 배차간격정보', '2026-08-27', '배차간격')],
  파주시: [src(15083827, '경기도 파주시_마을버스정보', '2026-08-13', '마을버스 첫차, 막차, 배차간격'), src(15138185, '경기도 파주시_버스노선정보', '2026-09-22', '다니는 노선과 차량 수(횟수 추정)')],
  양주시: [src(15150947, '경기도 양주시_버스정보 노선배차 현황', '2024-08-22', '첫차, 막차, 하루 횟수')],
};
S.연천군 = S.동두천시; S.포천시 = [...S.동두천시, ...S.남양주시, ...S.양주시]; S.구리시 = S.가평군 = S.남양주시;
S.의정부시 = [src(3072960, '경기도 의정부시_마을버스 정보', '2026-03-18', '마을버스 경유 정류장, 첫차, 막차, 하루 횟수'), ...S.양주시];
for (const t of ['의정부시', '양주시', '구리시', '포천시', '가평군']) S[t] = [...S[t], src(15129754, '국토교통부_대중교통 노선현황', '2026-07-03', '지금 다니는 노선인지 확인')];
for (const [slug, town] of Object.entries(CITY)) writeCity('gyeonggi-north', slug, { city: '경기 ' + town, sources: [{ name: '경기도_버스노선 경유정류소 정보(경기데이터드림)', license: FREE, url: 'https://data.gg.go.kr', date: '2026-12-24', for: '정류장 순서' }, ...(S[town] || [])], routes: out[town] });
for (const [t, R] of Object.entries(out)) { const n = k => R.filter(r => r.est?.includes(k)).length; console.log(t, R.length, '시간 추정', n('hours'), '횟수 추정', n('runs'), '차례 추정', n('stops')); }
console.log('자리가 튀어 뺀 정류장', odd.size, [...odd].join(', ')); console.log('뺀 노선', gone.length, gone.join(', ')); console.log('넣지 못한 노선', miss.length, miss.join(', '));
